import type { z } from 'zod';

export type ChatRole = 'system' | 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface Usage {
  inputTokens: number;
  outputTokens: number;
}

export interface CallContext {
  node: string;
  meta?: Record<string, unknown>;
}

export interface LlmClient {
  readonly model: string;
  withModel?(model: string): LlmClient;
  chat(messages: ChatMessage[], callContext: CallContext): Promise<{ content: string; usage: Usage }>;
  structured<S extends z.ZodType>(messages: ChatMessage[], schema: S, name: string, callContext: CallContext): Promise<{ value: z.infer<S>; usage: Usage }>;
}

export const LLM_CLIENT = Symbol('LLM_CLIENT');

export class StructuredOutputError extends Error {
  constructor(
    message: string,
    readonly usage: Usage,
  ) {
    super(message);
    this.name = 'StructuredOutputError';
  }
}

export const promptMessages = (system: string, user: string): ChatMessage[] => [
  { role: 'system', content: system },
  { role: 'user', content: user },
];
