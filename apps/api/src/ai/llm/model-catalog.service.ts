import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { parseEnv } from '../../config/env.js';

export interface ModelOption {
  id: string;
  name: string;
  inputPerMTok: number;
  outputPerMTok: number;
  isDefault: boolean;
}

interface OpenRouterModel {
  id: string;
  name: string;
  pricing?: { prompt?: string; completion?: string };
}

const splitModels = (value: string) =>
  value
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean);

@Injectable()
export class ModelCatalogService implements OnModuleInit {
  private readonly logger = new Logger(ModelCatalogService.name);
  private readonly env = parseEnv();
  private readonly catalog = new Map<string, Omit<ModelOption, 'isDefault'>>();
  readonly defaultModel = this.env.OPENROUTER_MODEL;
  readonly extraModels = splitModels(this.env.OPENROUTER_EXTRA_MODELS).filter((model) => model !== this.env.OPENROUTER_MODEL);

  async onModuleInit() {
    await this.refresh();
  }

  async refresh() {
    try {
      const response = await fetch(`${this.env.OPENROUTER_BASE_URL}/models`, { signal: AbortSignal.timeout(10_000) });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = (await response.json()) as { data: OpenRouterModel[] };

      for (const model of body.data) {
        this.catalog.set(model.id, {
          id: model.id,
          name: model.name,
          inputPerMTok: Number(model.pricing?.prompt ?? 0) * 1_000_000,
          outputPerMTok: Number(model.pricing?.completion ?? 0) * 1_000_000,
        });
      }

      const missing = [this.defaultModel, ...this.extraModels].filter((model) => !this.catalog.has(model));

      if (missing.length) this.logger.warn(`Modelos não encontrados no OpenRouter: ${missing.join(', ')}`);
    } catch (error) {
      this.logger.warn(`Catálogo do OpenRouter indisponível (${(error as Error).message}); custos usam LLM_PRICE_*.`);
    }
  }

  isAllowed(model: string) {
    return model === this.defaultModel || this.extraModels.includes(model);
  }

  options(): ModelOption[] {
    return [this.defaultModel, ...this.extraModels].map((id) => {
      const info = this.catalog.get(id);

      return {
        id,
        name: info?.name ?? id,
        inputPerMTok: info?.inputPerMTok ?? this.env.LLM_PRICE_INPUT_PER_MTOK,
        outputPerMTok: info?.outputPerMTok ?? this.env.LLM_PRICE_OUTPUT_PER_MTOK,
        isDefault: id === this.defaultModel,
      };
    });
  }

  costUsd(model: string, inputTokens: number, outputTokens: number) {
    const info = this.catalog.get(model);
    const input = info?.inputPerMTok ?? this.env.LLM_PRICE_INPUT_PER_MTOK;
    const output = info?.outputPerMTok ?? this.env.LLM_PRICE_OUTPUT_PER_MTOK;

    return (inputTokens * input + outputTokens * output) / 1_000_000;
  }
}
