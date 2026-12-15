import { Module } from '@nestjs/common';
import { parseEnv } from '../config/env.js';
import { createEmbeddingProvider, EMBEDDING_PROVIDER } from './embeddings/embedding.provider.js';
import { LLM_CLIENT } from './llm/llm.types.js';
import { ModelCatalogService } from './llm/model-catalog.service.js';
import { buildModelConfig, OpenRouterService } from './llm/openrouter.service.js';

@Module({
  providers: [
    { provide: EMBEDDING_PROVIDER, useFactory: () => createEmbeddingProvider(parseEnv()) },
    { provide: OpenRouterService, useFactory: () => new OpenRouterService(buildModelConfig(parseEnv())) },
    { provide: LLM_CLIENT, useExisting: OpenRouterService },
    ModelCatalogService,
  ],
  exports: [EMBEDDING_PROVIDER, LLM_CLIENT, OpenRouterService, ModelCatalogService],
})
export class AiModule {}
