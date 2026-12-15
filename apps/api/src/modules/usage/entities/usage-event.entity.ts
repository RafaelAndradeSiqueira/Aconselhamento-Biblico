import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type UsageEventType = 'conversation' | 'followup';

@Entity('usage_events')
export class UsageEvent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'user_id', nullable: true })
  userId: string | null;

  @Column('uuid', { name: 'message_id', nullable: true })
  messageId: string | null;

  @Column('varchar', { length: 20 })
  event: UsageEventType;

  @Column('varchar', { length: 12, nullable: true })
  kind: string | null;

  @Column('varchar', { length: 200, nullable: true })
  model: string | null;

  @Column('integer', { name: 'input_tokens', default: 0 })
  inputTokens: number;

  @Column('integer', { name: 'output_tokens', default: 0 })
  outputTokens: number;

  @Column('numeric', {
    name: 'cost_usd',
    precision: 12,
    scale: 6,
    default: 0,
    transformer: { to: (value: number) => value, from: (value: string) => Number(value) },
  })
  costUsd: number;

  @Column('smallint', { default: 0 })
  attempts: number;

  @Column('integer', { name: 'duration_ms', nullable: true })
  durationMs: number | null;

  @Column('boolean', { default: false })
  failed: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
