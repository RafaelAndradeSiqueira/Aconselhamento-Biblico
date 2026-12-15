import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import type { ModelOption } from '../../../ai/llm/model-catalog.service.js';

export class ListUsersQueryDto {
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(100)
  query?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  page?: number;
}

export class UpdateUserDto {
  @IsOptional()
  @IsBoolean()
  disabled?: boolean;

  @ValidateIf((dto: UpdateUserDto) => dto.model !== null && dto.model !== undefined)
  @IsString()
  @MaxLength(200)
  model?: string | null;
}

export interface AdminUserDto {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  emailVerified: boolean;
  disabled: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  conversationsThisMonth: number;
  model: string | null;
}

export interface AdminUsersPageDto {
  users: AdminUserDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AdminOverviewDto {
  users: { total: number; verified: number; disabled: number; newLast7Days: number };
  month: {
    conversations: number;
    followups: number;
    failed: number;
    tokens: number;
    costUsd: number;
    tokenCap: number;
    budgetUsd: number;
    paused: boolean;
    byKind: Array<{ event: string; kind: string; total: number; avgMs: number }>;
    byModel: Array<{ model: string; total: number; tokens: number; costUsd: number }>;
  };
  last30Days: Array<{ day: string; total: number; tokens: number }>;
  config: { model: string; models: ModelOption[]; dailyConversationLimit: number };
}
