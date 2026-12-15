import type { Env } from '../../config/env.js';
import { EMBEDDING_DIMENSIONS } from '../../modules/bible/bible.constants.js';

export interface EmbeddingProvider {
  readonly model: string;
  readonly dimensions: number;
  embed(texts: string[]): Promise<number[][]>;
}

export const EMBEDDING_PROVIDER = Symbol('EMBEDDING_PROVIDER');

export interface OpenRouterEmbeddingConfig {
  apiKey: string;
  baseURL: string;
  model: string;
  dimensions: number;
  appTitle: string;
  httpReferer: string;
  timeoutMs: number;
}

const MAX_CHARS_PER_TEXT = 8_000;

export class OpenRouterEmbeddingProvider implements EmbeddingProvider {
  constructor(
    private readonly config: OpenRouterEmbeddingConfig,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  get model() {
    return this.config.model;
  }

  get dimensions() {
    return this.config.dimensions;
  }

  async embed(texts: string[]): Promise<number[][]> {
    if (!texts.length) return [];
    if (!this.config.apiKey) throw new Error('OPENROUTER_API_KEY não configurada: não é possível gerar embeddings');

    const response = await this.fetchFn(`${this.config.baseURL.replace(/\/$/, '')}/embeddings`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.config.apiKey}`,
        'content-type': 'application/json',
        'X-Title': this.config.appTitle,
        ...(this.config.httpReferer ? { 'HTTP-Referer': this.config.httpReferer } : {}),
      },
      body: JSON.stringify({
        model: this.config.model,
        input: texts.map((text) => text.slice(0, MAX_CHARS_PER_TEXT)),
        dimensions: this.config.dimensions,
      }),
      signal: AbortSignal.timeout(this.config.timeoutMs),
    });

    if (!response.ok) throw new Error(`Falha no provedor de embeddings: HTTP ${response.status}`);

    const body = (await response.json()) as { data?: Array<{ index: number; embedding: number[] }> };
    const data = [...(body.data ?? [])].sort((a, b) => a.index - b.index);

    if (data.length !== texts.length) throw new Error(`Provedor de embeddings devolveu ${data.length} vetores para ${texts.length} textos`);

    for (const item of data) {
      if (item.embedding.length !== this.config.dimensions) throw new Error(`Embedding com dimensão inesperada (${item.embedding.length})`);
    }

    return data.map((item) => item.embedding);
  }
}

export function createEmbeddingProvider(env: Env): EmbeddingProvider {
  if (env.EMBEDDINGS_DIMENSIONS !== EMBEDDING_DIMENSIONS) {
    throw new Error(`EMBEDDINGS_DIMENSIONS=${env.EMBEDDINGS_DIMENSIONS} difere da coluna vector(${EMBEDDING_DIMENSIONS}) do banco`);
  }

  return new OpenRouterEmbeddingProvider({
    apiKey: env.OPENROUTER_API_KEY,
    baseURL: env.OPENROUTER_BASE_URL,
    model: env.EMBEDDINGS_MODEL,
    dimensions: env.EMBEDDINGS_DIMENSIONS,
    appTitle: env.OPENROUTER_APP_TITLE,
    httpReferer: env.OPENROUTER_HTTP_REFERER,
    timeoutMs: env.EMBEDDINGS_TIMEOUT_MS,
  });
}
