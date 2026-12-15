import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ModelCatalogService } from '../../ai/llm/model-catalog.service.js';
import { SessionsService } from '../auth/sessions.service.js';
import { CounselingService } from '../counseling/counseling.service.js';
import { APP_TIMEZONE, UsageService } from '../usage/usage.service.js';
import { UsersService } from '../users/users.service.js';
import type { AdminOverviewDto, AdminUsersPageDto, UpdateUserDto } from './dto/admin.dto.js';

const PAGE_SIZE = 25;

@Injectable()
export class AdminService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    private readonly usage: UsageService,
    private readonly counseling: CounselingService,
    private readonly catalog: ModelCatalogService,
  ) {}

  async overview(): Promise<AdminOverviewDto> {
    const [userRow] = (await this.dataSource.query(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE email_verified_at IS NOT NULL)::int AS verified,
              count(*) FILTER (WHERE disabled_at IS NOT NULL)::int AS disabled,
              count(*) FILTER (WHERE created_at >= now() - interval '7 days')::int AS new_7d
         FROM users`,
    )) as Array<{ total: number; verified: number; disabled: number; new_7d: number }>;
    const [month, breakdown] = await Promise.all([this.usage.monthUsage(), this.usage.monthBreakdown()]);
    const sum = (predicate: (row: (typeof breakdown.byKind)[number]) => boolean) =>
      breakdown.byKind.filter(predicate).reduce((total, row) => total + row.total, 0);

    return {
      users: { total: userRow!.total, verified: userRow!.verified, disabled: userRow!.disabled, newLast7Days: userRow!.new_7d },
      month: {
        conversations: sum((row) => row.event === 'conversation'),
        followups: sum((row) => row.event === 'followup'),
        failed: sum((row) => row.kind === 'erro'),
        tokens: month.tokens,
        costUsd: month.costUsd,
        tokenCap: month.tokenCap,
        budgetUsd: month.budgetUsd,
        paused: month.paused,
        byKind: breakdown.byKind,
        byModel: breakdown.byModel,
      },
      last30Days: breakdown.daily,
      config: { model: this.counseling.model, models: this.catalog.options(), dailyConversationLimit: this.usage.dailyLimit },
    };
  }

  async listUsers(query = '', page = 1): Promise<AdminUsersPageDto> {
    const pattern = `%${query.toLowerCase().replace(/[%_\\]/g, '\\$&')}%`;
    const offset = (page - 1) * PAGE_SIZE;
    const rows = (await this.dataSource.query(
      `SELECT u.id, u.name, u.email, u.role, u.email_verified_at, u.disabled_at, u.created_at, u.last_login_at, u.llm_model,
              (SELECT count(*)::int FROM usage_events e
                WHERE e.user_id = u.id AND e.event = 'conversation'
                  AND e.created_at >= (date_trunc('month', now() AT TIME ZONE '${APP_TIMEZONE}') AT TIME ZONE '${APP_TIMEZONE}')) AS conversations_month,
              count(*) OVER()::int AS total
         FROM users u
        WHERE lower(u.email) LIKE $1 OR lower(u.name) LIKE $1
        ORDER BY u.created_at DESC
        LIMIT ${PAGE_SIZE} OFFSET $2`,
      [pattern, offset],
    )) as Array<{
      id: string;
      name: string;
      email: string;
      role: 'user' | 'admin';
      email_verified_at: Date | null;
      disabled_at: Date | null;
      created_at: Date;
      last_login_at: Date | null;
      llm_model: string | null;
      conversations_month: number;
      total: number;
    }>;

    return {
      users: rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        emailVerified: Boolean(row.email_verified_at),
        disabled: Boolean(row.disabled_at),
        createdAt: row.created_at.toISOString(),
        lastLoginAt: row.last_login_at?.toISOString() ?? null,
        conversationsThisMonth: row.conversations_month,
        model: row.llm_model,
      })),
      total: rows[0]?.total ?? 0,
      page,
      pageSize: PAGE_SIZE,
    };
  }

  async updateUser(actorId: string, userId: string, dto: UpdateUserDto): Promise<void> {
    if (dto.disabled === undefined && dto.model === undefined) throw new BadRequestException('Nada para alterar.');
    if (dto.model !== undefined) await this.setModel(userId, dto.model);
    if (dto.disabled !== undefined) await this.setDisabled(actorId, userId, dto.disabled);
  }

  async setModel(userId: string, model: string | null): Promise<void> {
    if (model !== null && !this.catalog.isAllowed(model)) throw new BadRequestException('Modelo não liberado na configuração do app.');
    if (!(await this.users.findById(userId))) throw new NotFoundException('Usuário não encontrado.');
    await this.users.update(userId, { llmModel: model === this.catalog.defaultModel ? null : model });
  }

  async setDisabled(actorId: string, userId: string, disabled: boolean): Promise<void> {
    const user = await this.users.findById(userId);

    if (!user) throw new NotFoundException('Usuário não encontrado.');
    if (user.id === actorId || user.role === 'admin') throw new BadRequestException('Não é possível desativar um administrador.');
    await this.users.update(userId, { disabledAt: disabled ? new Date() : null });
    if (disabled) await this.sessions.revokeAll(userId);
  }
}
