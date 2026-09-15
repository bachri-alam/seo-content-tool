import type { ZodType } from "zod";

export type ModelTier = "fast" | "smart";

export interface ChatRequest {
  model: string;
  system: string;
  prompt: string;
  maxTokens: number;
  temperature?: number;
  /** When present the provider constrains the reply to this schema. */
  schema?: ZodType<unknown>;
  schemaName?: string;
}

export interface ChatResponse {
  text: string;
  /** The model hit the output-token ceiling before finishing. */
  truncated: boolean;
  inputTokens: number;
  outputTokens: number;
  /** Set when the provider parsed a schema-constrained reply for us. */
  parsed?: unknown;
}

export interface AiProvider {
  readonly id: string;
  readonly label: string;
  modelFor(tier: ModelTier): string;
  chat(request: ChatRequest): Promise<ChatResponse>;
}
