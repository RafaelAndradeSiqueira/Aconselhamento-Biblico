import { Injectable } from '@nestjs/common';
import type { ChatGeneration, LLMResult } from '@langchain/core/outputs';
import { ChatOpenAI } from '@langchain/openai';
import { AIMessage, createAgent, HumanMessage, providerStrategy, SystemMessage, toolStrategy, type BaseMessage, type TypedToolStrategy } from 'langchain';
import type { z } from 'zod';
import type { Env } from '../../config/env.js';
import { StructuredOutputError, type CallContext, type ChatMessage, type LlmClient, type Usage } from './llm.types.js';

export interface ModelConfig {
  apiKey: string;
  baseURL: string;
  httpReferer: string;
  xTitle: string;
  models: string[];
  temperature: number;
  timeoutMs: number;
  maxRetries: number;
  structuredStrategy: 'provider' | 'tool';
}

const AGENT_RECURSION_LIMIT = 5;

export function buildModelConfig(env: Env): ModelConfig {
  const fallbacks = env.OPENROUTER_FALLBACK_MODELS.split(',')
    .map((model) => model.trim())
    .filter(Boolean);

  return {
    apiKey: env.OPENROUTER_API_KEY,
    baseURL: env.OPENROUTER_BASE_URL,
    httpReferer: env.OPENROUTER_HTTP_REFERER,
    xTitle: env.OPENROUTER_APP_TITLE,
    models: [...new Set([env.OPENROUTER_MODEL, ...fallbacks])],
    temperature: env.LLM_TEMPERATURE,
    timeoutMs: env.LLM_TIMEOUT_MS,
    maxRetries: env.LLM_MAX_RETRIES,
    structuredStrategy: env.LLM_STRUCTURED_STRATEGY,
  };
}

const toLangChainMessages = (messages: ChatMessage[]): BaseMessage[] =>
  messages.map((message) => {
    switch (message.role) {
      case 'system':
        return new SystemMessage({ content: message.content });
      case 'user':
        return new HumanMessage({ content: message.content });
      case 'assistant':
        return new AIMessage({ content: message.content });
    }
  });

const tokensOf = (message: AIMessage): Usage => ({
  inputTokens: message.usage_metadata?.input_tokens ?? 0,
  outputTokens: message.usage_metadata?.output_tokens ?? 0,
});

@Injectable()
export class OpenRouterService implements LlmClient {
  readonly model: string;
  private readonly chatModel: ChatOpenAI;
  private readonly variants = new Map<string, OpenRouterService>();

  constructor(private readonly config: ModelConfig) {
    this.model = config.models[0]!;
    this.chatModel = new ChatOpenAI({
      apiKey: config.apiKey || 'sem-chave',
      model: config.models[0],
      temperature: config.temperature,
      timeout: config.timeoutMs,
      maxRetries: config.maxRetries,
      configuration: {
        baseURL: config.baseURL,
        defaultHeaders: { ...(config.httpReferer ? { 'HTTP-Referer': config.httpReferer } : {}), 'X-Title': config.xTitle },
      },
      modelKwargs: config.models.length > 1 ? { models: config.models } : {},
    });
  }

  withModel(model: string): OpenRouterService {
    if (model === this.model) return this;
    let client = this.variants.get(model);

    if (!client) {
      client = new OpenRouterService({ ...this.config, models: [model, ...this.config.models.filter((item) => item !== model)] });
      this.variants.set(model, client);
    }

    return client;
  }

  private assertKey() {
    if (!this.config.apiKey) throw new Error('OPENROUTER_API_KEY não configurada');
  }

  async chat(messages: ChatMessage[], callContext: CallContext) {
    this.assertKey();

    const message = (await this.chatModel.invoke(toLangChainMessages(messages), {
      runName: `counseling:${callContext.node}`,
      tags: [callContext.node],
      metadata: callContext.meta,
    })) as AIMessage;

    return { content: typeof message.content === 'string' ? message.content : JSON.stringify(message.content), usage: tokensOf(message) };
  }

  async structured<S extends z.ZodType>(messages: ChatMessage[], schema: S, name: string, callContext: CallContext) {
    this.assertKey();

    const usage: Usage = { inputTokens: 0, outputTokens: 0 };
    const usageCounter = {
      handleLLMEnd(llmResult: LLMResult) {
        for (const generation of llmResult.generations.flat() as Array<Partial<ChatGeneration>>) {
          if (!generation.message || !AIMessage.isInstance(generation.message)) continue;
          const tokens = tokensOf(generation.message);

          usage.inputTokens += tokens.inputTokens;
          usage.outputTokens += tokens.outputTokens;
        }
      },
    };
    const fail = (reason: string) => new StructuredOutputError(`Saída estruturada inválida (${name}): ${reason}`, usage);
    const domainSchema: z.ZodType = schema;
    const input = { messages: toLangChainMessages(messages) };
    const runConfig = {
      runName: `counseling:${name}`,
      tags: [callContext.node],
      metadata: callContext.meta,
      callbacks: [usageCounter],
      recursionLimit: AGENT_RECURSION_LIMIT,
    };
    let structuredResponse: unknown;

    try {
      const result =
        this.config.structuredStrategy === 'tool'
          ? await createAgent({
              model: this.chatModel,
              tools: [],
              responseFormat: toolStrategy(domainSchema, { handleError: false }) as TypedToolStrategy<Record<string, unknown>>,
            }).invoke(input, runConfig)
          : await createAgent({ model: this.chatModel, tools: [], responseFormat: providerStrategy(domainSchema) }).invoke(input, runConfig);

      structuredResponse = result.structuredResponse;
    } catch (requestError) {
      throw fail(requestError instanceof Error ? requestError.message : 'erro desconhecido');
    }

    const parsed = schema.safeParse(structuredResponse);

    if (!parsed.success) {
      throw fail(
        parsed.error.issues
          .slice(0, 5)
          .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
          .join('; '),
      );
    }

    return { value: parsed.data as z.infer<S>, usage };
  }
}
