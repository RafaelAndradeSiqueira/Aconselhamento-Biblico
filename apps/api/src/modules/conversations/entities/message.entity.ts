import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import type { Conversation } from './conversation.entity.js';

export type MessageRole = 'user' | 'assistant';
export type MessageStatus = 'processing' | 'done' | 'error';

@Entity('messages')
export class Message {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { name: 'conversation_id' })
  conversationId: string;

  @ManyToOne('Conversation', (conversation: Conversation) => conversation.messages, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'conversation_id' })
  conversation: Relation<Conversation>;

  @Column('smallint')
  position: number;

  @Column('varchar', { length: 10 })
  role: MessageRole;

  @Column('text', { name: 'content_enc', nullable: true })
  contentEnc: string | null;

  @Column('text', { name: 'result_enc', nullable: true })
  resultEnc: string | null;

  @Column('varchar', { length: 12, default: 'done' })
  status: MessageStatus;

  @Column('varchar', { length: 20, nullable: true })
  stage: string | null;

  @Column('varchar', { length: 12, nullable: true })
  kind: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @Column('timestamptz', { name: 'completed_at', nullable: true })
  completedAt: Date | null;
}
