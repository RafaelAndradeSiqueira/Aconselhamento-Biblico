import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { ModelCatalogService } from '../../ai/llm/model-catalog.service.js';
import { parseEnv } from '../../config/env.js';
import { UsageEvent, type UsageEventType } from './entities/usage-event.entity.js';

export const APP_TIMEZONE = 'America/Sao_Paulo';
const startOf = (unit: 'day' | 'month') => `(date_trunc('${unit}', now() AT TIME ZONE '${APP_TIMEZONE}') AT TIME ZONE '${APP_TIMEZONE}')`;

export interface UsageResult {
  kind: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  attempts: number;
  durationMs: number;
}

export interface MonthUsage {
  tokens: number;
  costUsd: number;
  tokenCap: number;
  budgetUsd: number;
  paused: boolean;
}

@Injectable()
export class UsageService {
  private readonly env = parseEnv();

  constructor(
    @InjectRepository(UsageEvent) private readonly events: Repository<UsageEvent>,
    private readonly catalog: ModelCatalogService,
  ) {}

  get dailyLimit() {
    return this.env.DAILY_CONVERSATION_LIMIT;
  }

  async conversationsToday(userId: string): Promise<number> {
    const [row] = await this.events.query(
      `SELECT count(*)::int AS total FROM usage_events WHERE user_id = $1 AND event = 'conversation' AND created_at >= ${startOf('day')}`,
      [userId],
    );

    return (row as { total: number }).total;
  }

  async monthUsage(): Promise<MonthUsage> {
    const [row] = await this.events.query(
      `SELECT coalesce(sum(input_tokens + output_tokens), 0)::bigint AS tokens, coalesce(sum(cost_usd), 0)::float AS cost FROM usage_events WHERE created_at >= ${startOf('month')}`,
    );
    const tokens = Number((row as { tokens: string }).tokens);
    const costUsd = (row as { cost: number }).cost;

    return {
      tokens,
      costUsd,
      tokenCap: this.env.MONTHLY_TOKEN_CAP,
      budgetUsd: this.env.MONTHLY_BUDGET_USD,
      paused: tokens >= this.env.MONTHLY_TOKEN_CAP || costUsd >= this.env.MONTHLY_BUDGET_USD,
    };
  }

  async assertMonthlyCap(): Promise<void> {
    if ((await this.monthUsage()).paused) {
      throw new HttpException(
        'O app atingiu o limite de uso deste mês e está pausado para novos envios. Suas conversas continuam disponíveis. Tente novamente no próximo mês.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }

  async assertCanStartConversation(userId: string): Promise<void> {
    if ((await this.conversationsToday(userId)) >= this.dailyLimit) {
      throw new HttpException(
        `Você já começou ${this.dailyLimit} conversas hoje, o limite diário. Amanhã você pode começar outras; até lá, pode continuar as conversas abertas.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.assertMonthlyCap();
  }

  async start(userId: string, event: UsageEventType, messageId: string): Promise<string> {
    const { identifiers } = await this.events.insert({ userId, event, messageId });

    return (identifiers[0] as { id: string }).id;
  }

  async finish(eventId: string, result: UsageResult | null): Promise<void> {
    if (!result) {
      await this.events.update(eventId, { failed: true });

      return;
    }

    const costUsd = this.catalog.costUsd(result.model, result.inputTokens, result.outputTokens);

    await this.events.update(eventId, {
      kind: result.kind,
      model: result.model.slice(0, 200),
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
      costUsd,
      attempts: result.attempts,
      durationMs: result.durationMs,
      failed: false,
    });
  }

  async monthBreakdown() {
    const rows = (await this.events.query(
      `SELECT event, coalesce(kind, CASE WHEN failed THEN 'erro' ELSE 'em andamento' END) AS kind, count(*)::int AS total,
              coalesce(avg(duration_ms), 0)::int AS avg_ms
         FROM usage_events WHERE created_at >= ${startOf('month')} GROUP BY 1, 2 ORDER BY 1, 3 DESC`,
    )) as Array<{ event: string; kind: string; total: number; avg_ms: number }>;
    const daily = (await this.events.query(
      `SELECT to_char(created_at AT TIME ZONE '${APP_TIMEZONE}', 'YYYY-MM-DD') AS day, count(*)::int AS total,
              coalesce(sum(input_tokens + output_tokens), 0)::bigint AS tokens
         FROM usage_events WHERE created_at >= now() - interval '30 days' GROUP BY 1 ORDER BY 1`,
    )) as Array<{ day: string; total: number; tokens: string }>;

    const models = (await this.events.query(
      `SELECT model, count(*)::int AS total, coalesce(sum(input_tokens + output_tokens), 0)::bigint AS tokens, coalesce(sum(cost_usd), 0)::float AS cost
         FROM usage_events WHERE created_at >= ${startOf('month')} AND model IS NOT NULL GROUP BY 1 ORDER BY 2 DESC`,
    )) as Array<{ model: string; total: number; tokens: string; cost: number }>;

    return {
      byModel: models.map((row) => ({ model: row.model, total: row.total, tokens: Number(row.tokens), costUsd: row.cost })),
      byKind: rows.map((row) => ({ event: row.event, kind: row.kind, total: row.total, avgMs: row.avg_ms })),
      daily: daily.map((row) => ({ day: row.day, total: row.total, tokens: Number(row.tokens) })),
    };
  }
}
