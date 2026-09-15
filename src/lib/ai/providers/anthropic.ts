import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { AppSettings } from "../../settings";
import type { AiProvider, ChatRequest, ChatResponse, ModelTier } from "./types";

/**
 * The Claude 5 family (and Opus 4.7/4.8) removed the sampling parameters and
 * assistant-message prefill: sending `temperature`, `top_p`, `top_k` or a
 * trailing assistant turn returns a 400. Older models still accept them.
 */
export function rejectsSamplingParams(model: string): boolean {
  return (
    /^claude-(fable|mythos)-5/.test(model) ||
    /^claude-opus-5/.test(model) ||
    /^claude-sonnet-5/.test(model) ||
    /^claude-opus-4-[78]/.test(model) ||
    /^claude-mythos-preview/.test(model)
  );
}

export function createAnthropicProvider(settings: AppSettings): AiProvider {
  const client = new Anthropic({
    apiKey: settings.anthropicApiKey,
    maxRetries: 2,
    // Identity-linked keys must name the workspace they act in.
    defaultHeaders: settings.anthropicWorkspaceId
      ? { "anthropic-workspace-id": settings.anthropicWorkspaceId }
      : undefined,
  });

  return {
    id: "anthropic",
    label: "Anthropic",
    modelFor(tier: ModelTier) {
      return tier === "fast" ? settings.modelFast : settings.modelSmart;
    },
    async chat(request: ChatRequest): Promise<ChatResponse> {
      const noSampling = rejectsSamplingParams(request.model);
      const message = await client.messages
        .stream({
          model: request.model,
          max_tokens: request.maxTokens,
          system: request.system,
          messages: [{ role: "user", content: request.prompt }],
          ...(request.schema ? { output_config: { format: zodOutputFormat(request.schema) } } : {}),
          ...(noSampling || request.temperature === undefined
            ? {}
            : { temperature: request.temperature }),
        })
        .finalMessage();

      let parsed: unknown;
      if (request.schema) {
        // Accessing parsed_output throws when the model's JSON is malformed.
        try {
          parsed = message.parsed_output ?? undefined;
        } catch {
          parsed = undefined;
        }
      }

      return {
        text: message.content
          .filter((b): b is Anthropic.TextBlock => b.type === "text")
          .map((b) => b.text)
          .join(""),
        truncated: message.stop_reason === "max_tokens",
        inputTokens: message.usage.input_tokens ?? 0,
        outputTokens: message.usage.output_tokens ?? 0,
        parsed,
      };
    },
  };
}

export function isAnthropicApiError(err: unknown): err is InstanceType<typeof Anthropic.APIError> {
  return err instanceof Anthropic.APIError;
}
