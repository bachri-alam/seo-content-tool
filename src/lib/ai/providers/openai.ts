import * as z from "zod/v4";
import type { AppSettings } from "../../settings";
import type { AiProvider, ChatRequest, ChatResponse, ModelTier } from "./types";

/**
 * Strict JSON-schema mode requires every property to be listed in `required`
 * and objects to forbid extra keys. Zod emits `default` keywords and marks
 * defaulted fields optional, which leaves the constraint under-specified, the
 * model then stalls instead of answering. Normalise the schema before sending.
 */
export function strictifyJsonSchema(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(strictifyJsonSchema);
  if (!node || typeof node !== "object") return node;

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    if (key === "$schema" || key === "default") continue;
    out[key] = strictifyJsonSchema(value);
  }
  if (out.type === "object" && out.properties && typeof out.properties === "object") {
    out.required = Object.keys(out.properties as Record<string, unknown>);
    out.additionalProperties = false;
  }
  return out;
}

export function toStrictJsonSchema(schema: z.ZodType): Record<string, unknown> {
  return strictifyJsonSchema(z.toJSONSchema(schema, { io: "input" })) as Record<string, unknown>;
}

/**
 * Free inference tiers typically allow a single in-flight request and answer
 * 429 to anything else, so calls are queued rather than fired concurrently.
 */
class RequestQueue {
  private chain: Promise<unknown> = Promise.resolve();
  private active = 0;

  constructor(private readonly limit: number) {}

  run<T>(task: () => Promise<T>): Promise<T> {
    if (this.limit > 1 && this.active < this.limit) {
      this.active += 1;
      return task().finally(() => {
        this.active -= 1;
      });
    }
    const result = this.chain.then(task, task);
    this.chain = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}

interface QueueEntry {
  queue: RequestQueue;
  lastUsed: number;
}

const queues = new Map<string, QueueEntry>();
const QUEUE_IDLE_MS = 60 * 60 * 1000;

/**
 * The queue is per account, not per endpoint.
 *
 * The limit being modelled is "this API key allows one request at a time", so
 * sharing a queue across accounts would make one person's rate limit backoff,
 * which can run to minutes, stall everybody else pointed at the same provider.
 */
function queueFor(ownerId: string, baseUrl: string, limit: number): RequestQueue {
  const now = Date.now();
  for (const [key, entry] of queues) {
    if (now - entry.lastUsed > QUEUE_IDLE_MS) queues.delete(key);
  }

  const key = `${ownerId}|${baseUrl}|${limit}`;
  const existing = queues.get(key);
  if (existing) {
    existing.lastUsed = now;
    return existing.queue;
  }
  const queue = new RequestQueue(limit);
  queues.set(key, { queue, lastUsed: now });
  return queue;
}

export class OpenAiCompatibleError extends Error {
  status: number;
  /** True when the provider already exhausted its own retry budget. */
  exhausted: boolean;
  constructor(status: number, message: string, exhausted = false) {
    super(message);
    this.status = status;
    this.exhausted = exhausted;
    this.name = "OpenAiCompatibleError";
  }
}

/**
 * Free tiers rate-limit per model and rarely send Retry-After, so the wait has
 * to be generous, a few seconds is not enough to clear a per-minute quota.
 */
const RETRY_DELAYS_MS = [20000, 45000, 90000, 150000];

function retryDelay(attempt: number, response?: Response): number {
  const header = response?.headers.get("retry-after");
  if (header) {
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds > 0) return Math.min(seconds * 1000, 300000);
  }
  const base = RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];
  return base + Math.floor(Math.random() * 3000); // jitter avoids lockstep retries
}

interface StreamOutcome {
  content: string;
  finishReason: string | null;
  inputTokens: number;
  outputTokens: number;
}

async function readStream(response: Response): Promise<StreamOutcome> {
  const reader = response.body?.getReader();
  if (!reader) throw new OpenAiCompatibleError(502, "Empty response body");

  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let finishReason: string | null = null;
  let inputTokens = 0;
  let outputTokens = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;

      let event: {
        choices?: { delta?: { content?: string }; finish_reason?: string | null }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      try {
        event = JSON.parse(payload);
      } catch {
        continue; // keep-alive or partial frame
      }

      const choice = event.choices?.[0];
      // Reasoning models also stream `reasoning_content`; it is deliberately
      // ignored so it never leaks into the answer.
      if (choice?.delta?.content) content += choice.delta.content;
      if (choice?.finish_reason) finishReason = choice.finish_reason;
      if (event.usage) {
        inputTokens = event.usage.prompt_tokens ?? inputTokens;
        outputTokens = event.usage.completion_tokens ?? outputTokens;
      }
    }
  }

  return { content, finishReason, inputTokens, outputTokens };
}

export function createOpenAiCompatibleProvider(
  settings: AppSettings,
  ownerId: string,
): AiProvider {
  const baseUrl = settings.openaiBaseUrl.replace(/\/+$/, "");
  const queue = queueFor(ownerId, baseUrl, Math.max(1, settings.openaiConcurrency));

  return {
    id: "openai",
    label: settings.openaiLabel || "OpenAI-compatible",
    modelFor(tier: ModelTier) {
      return tier === "fast" ? settings.openaiModelFast : settings.openaiModelSmart;
    },
    async chat(request: ChatRequest): Promise<ChatResponse> {
      const body: Record<string, unknown> = {
        model: request.model,
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.prompt },
        ],
        max_tokens: request.maxTokens,
        stream: true,
        stream_options: { include_usage: true },
      };
      if (request.temperature !== undefined) body.temperature = request.temperature;
      if (request.schema) {
        body.response_format = {
          type: "json_schema",
          json_schema: {
            name: request.schemaName ?? "response",
            schema: toStrictJsonSchema(request.schema as z.ZodType),
            strict: true,
          },
        };
      }

      const attempt = async (): Promise<ChatResponse> => {
        const response = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${settings.openaiApiKey}`,
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(settings.openaiTimeoutMs),
        });

        if (!response.ok) {
          const detail = await response.text();
          const error = new OpenAiCompatibleError(
            response.status,
            detail.slice(0, 400) || response.statusText,
          );
          (error as OpenAiCompatibleError & { response?: Response }).response = response;
          throw error;
        }

        const outcome = await readStream(response);
        return {
          text: outcome.content,
          truncated: outcome.finishReason === "length",
          inputTokens: outcome.inputTokens,
          outputTokens: outcome.outputTokens,
        };
      };

      // Free tiers throttle hard; back off and retry rather than failing a step.
      const maxTries = RETRY_DELAYS_MS.length + 1;
      return queue.run(async () => {
        for (let tries = 1; tries <= maxTries; tries++) {
          try {
            return await attempt();
          } catch (err) {
            const isRateLimit = err instanceof OpenAiCompatibleError && err.status === 429;
            const retryable =
              isRateLimit ||
              (err instanceof OpenAiCompatibleError && err.status >= 500) ||
              (err as Error).name === "TimeoutError";

            if (!retryable) throw err;
            if (tries === maxTries) {
              if (isRateLimit) {
                throw new OpenAiCompatibleError(
                  429,
                  `${request.model} is rate limited on this plan and did not free up after ${maxTries} attempts over several minutes. Pick a different model in Settings, on a free tier the heavily-shared models are throttled hardest.`,
                  true,
                );
              }
              throw err;
            }
            const response = (err as OpenAiCompatibleError & { response?: Response }).response;
            await new Promise((r) => setTimeout(r, retryDelay(tries - 1, response)));
          }
        }
        throw new OpenAiCompatibleError(429, "Retry budget exhausted", true);
      });
    },
  };
}
