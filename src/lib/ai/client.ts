import type { ZodType } from "zod";
import { aiIsConfigured } from "../settings";
import type { RunContext } from "../context";
import { mockResponse } from "./mock";
import { createAnthropicProvider, isAnthropicApiError } from "./providers/anthropic";
import { createOpenAiCompatibleProvider, OpenAiCompatibleError } from "./providers/openai";
import type { AiProvider, ModelTier } from "./providers/types";

export type { ModelTier } from "./providers/types";
export { rejectsSamplingParams } from "./providers/anthropic";

export interface Usage {
  inputTokens: number;
  outputTokens: number;
  calls: number;
}

export const emptyUsage = (): Usage => ({ inputTokens: 0, outputTokens: 0, calls: 0 });

export class AiNotConfiguredError extends Error {
  constructor() {
    super(
      "No AI provider is configured. Open Settings and add a key for Anthropic or an OpenAI-compatible endpoint.",
    );
    this.name = "AiNotConfiguredError";
  }
}

export function aiConfigured(settings: RunContext["settings"]): boolean {
  if (process.env.MOCK_AI === "1") return true;
  return aiIsConfigured(settings);
}

function getProvider(ctx: RunContext): AiProvider {
  const { settings } = ctx;
  if (!aiIsConfigured(settings)) throw new AiNotConfiguredError();
  return settings.aiProvider === "openai"
    ? createOpenAiCompatibleProvider(settings, ctx.userId)
    : createAnthropicProvider(settings);
}

/** One cheap round trip, used by the Settings page to verify the configuration. */
export async function testConnection(ctx: RunContext): Promise<{
  ok: boolean;
  provider?: string;
  model?: string;
  error?: string;
}> {
  let provider: AiProvider;
  try {
    provider = getProvider(ctx);
  } catch (err) {
    return { ok: false, error: (err as Error).message };
  }

  const model = provider.modelFor("fast");
  try {
    const response = await provider.chat({
      model,
      system: "You answer with a single word.",
      prompt: "Reply with: ok",
      maxTokens: 512,
    });
    if (!response.text.trim() && !response.truncated) {
      return {
        ok: false,
        provider: provider.label,
        model,
        error: "The model returned an empty response.",
      };
    }
    return { ok: true, provider: provider.label, model };
  } catch (err) {
    return { ok: false, provider: provider.label, model, error: explain(err) };
  }
}

function explain(err: unknown): string {
  if (isAnthropicApiError(err)) {
    const body = err.message ?? "";
    if (/anthropic-workspace-id is required/i.test(body)) {
      return "This key is identity-linked, so it needs a Workspace ID. Open console.anthropic.com → Settings → Workspaces, click your workspace, and copy the id from the address bar (it starts with wrkspc_). Paste it in the Workspace ID field below. Alternatively create a workspace-scoped API key instead.";
    }
    if (err.status === 401 || err.status === 403)
      return `Anthropic rejected the key (${err.status}). Check that it is correct and still active.`;
    if (/credit balance is too low|insufficient/i.test(body))
      return "The Anthropic account is out of credit. Top it up, or switch the provider above to an OpenAI-compatible endpoint.";
    return `Anthropic API error ${err.status ?? ""}: ${body}`.trim();
  }
  if (err instanceof OpenAiCompatibleError) {
    if (err.status === 401 || err.status === 403)
      return `The endpoint rejected the key (${err.status}). Check the key and the base URL.`;
    if (err.status === 404)
      return `The endpoint returned 404, that model is probably not available to this account. Check the model id. (${err.message})`;
    if (err.status === 429) {
      return err.exhausted
        ? err.message
        : "The endpoint is rate limiting (429). Free tiers usually allow one request at a time; lower the concurrency to 1 and retry.";
    }
    return `Endpoint error ${err.status}: ${err.message}`;
  }
  if ((err as Error).name === "TimeoutError") {
    return "The request timed out. Free inference tiers can queue for minutes, raise the timeout in Settings, or pick a lighter model.";
  }
  return (err as Error).message;
}

interface CallOptions {
  ctx: RunContext;
  tier: ModelTier;
  system: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  usage?: Usage;
}

/**
 * Current models think before answering, and those thinking tokens are billed
 * against the same output budget as the answer. A budget sized only for the
 * answer gets consumed by thinking and truncates the output mid-sentence, so
 * every call retries with a doubled budget when the model reports it ran out.
 */
const MAX_TOKEN_CEILING = 64000;

function nextBudget(budget: number): number {
  return Math.min(budget * 2, MAX_TOKEN_CEILING);
}

function record(usage: Usage | undefined, input: number, output: number): void {
  if (!usage) return;
  usage.calls += 1;
  usage.inputTokens += input;
  usage.outputTokens += output;
}

export async function callText(opts: CallOptions & { label?: string }): Promise<string> {
  if (process.env.MOCK_AI === "1") {
    record(opts.usage, Math.ceil(opts.prompt.length / 4), 400);
    await new Promise((r) => setTimeout(r, 250));
    return mockResponse(opts.system, opts.prompt).trim();
  }

  const provider = getProvider(opts.ctx);
  const model = provider.modelFor(opts.tier);
  let budget = opts.maxTokens ?? 32000;

  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await provider.chat({
      model,
      system: opts.system,
      prompt: opts.prompt,
      maxTokens: budget,
      temperature: opts.temperature,
    });
    record(opts.usage, response.inputTokens, response.outputTokens);
    if (!response.truncated) return response.text.trim();
    if (budget >= MAX_TOKEN_CEILING) break;
    budget = nextBudget(budget);
  }
  throw new Error(
    `${opts.label ?? "Content generation"}: the model ran out of output budget even at ${budget} tokens. Try a shorter content type, or split the piece into sections.`,
  );
}

export function extractJson(raw: string): string {
  let text = raw.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();
  const start = text.search(/[[{]/);
  if (start === -1) return text;
  const open = text[start];
  const close = open === "{" ? "}" : "]";
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth += 1;
    else if (ch === close) {
      depth -= 1;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return text.slice(start);
}

export async function callJson<T>(
  opts: CallOptions & { schema: ZodType<T>; label: string },
): Promise<T> {
  if (process.env.MOCK_AI === "1") {
    record(opts.usage, Math.ceil(opts.prompt.length / 4), 400);
    await new Promise((r) => setTimeout(r, 250));
    return opts.schema.parse(JSON.parse(extractJson(mockResponse(opts.system, opts.prompt))));
  }

  const provider = getProvider(opts.ctx);
  const model = provider.modelFor(opts.tier);
  let budget = opts.maxTokens ?? 8000;
  let lastError = "";

  for (let attempt = 1; attempt <= 3; attempt++) {
    const prompt =
      attempt === 1
        ? opts.prompt
        : `${opts.prompt}\n\n---\nYour previous response was rejected: ${lastError}\nReturn corrected, complete output that satisfies every required field.`;

    try {
      // Schema-constrained output: no prefill, no code fences, no JSON repair.
      const response = await provider.chat({
        model,
        system: opts.system,
        prompt,
        maxTokens: budget,
        temperature: opts.temperature,
        schema: opts.schema as ZodType<unknown>,
        schemaName: opts.label.replace(/[^a-zA-Z0-9_]+/g, "_").slice(0, 40) || "response",
      });
      record(opts.usage, response.inputTokens, response.outputTokens);

      if (response.truncated) {
        lastError = `the response was cut off at ${budget} output tokens`;
        if (budget >= MAX_TOKEN_CEILING) break;
        budget = nextBudget(budget);
        continue;
      }

      if (response.parsed !== undefined && response.parsed !== null) {
        const validated = opts.schema.safeParse(response.parsed);
        if (validated.success) return validated.data;
        lastError = issueSummary(validated.error);
        continue;
      }

      const validated = opts.schema.safeParse(JSON.parse(extractJson(response.text)));
      if (validated.success) return validated.data;
      lastError = issueSummary(validated.error);
    } catch (err) {
      lastError = explain(err);
      // Auth and validation failures will not be fixed by retrying the prompt.
      const status = isAnthropicApiError(err)
        ? err.status
        : err instanceof OpenAiCompatibleError
          ? err.status
          : undefined;
      const exhausted = err instanceof OpenAiCompatibleError && err.exhausted;
      if (exhausted || (status && status !== 429 && status < 500)) {
        throw new Error(`${opts.label}: ${lastError}`);
      }
    }
  }
  throw new Error(`${opts.label}: could not obtain valid output after 3 attempts (${lastError})`);
}

function issueSummary(error: { issues: { path: PropertyKey[]; message: string }[] }): string {
  return error.issues
    .slice(0, 8)
    .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("; ");
}
