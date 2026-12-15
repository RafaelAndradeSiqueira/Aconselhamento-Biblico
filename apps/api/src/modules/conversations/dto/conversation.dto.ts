import { Transform } from 'class-transformer';
import { IsString, MaxLength, MinLength } from 'class-validator';
import type { CounselingResult } from '../../counseling/graph/counseling.state.js';
import type { MessageRole, MessageStatus } from '../entities/message.entity.js';

export const RELATO_MIN_LENGTH = 20;
export const MESSAGE_MAX_LENGTH = 4000;
export const MAX_USER_MESSAGES = 3;

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class StartConversationDto {
  @Transform(trim)
  @IsString()
  @MinLength(RELATO_MIN_LENGTH, { message: `Conte um pouco mais sobre o que você está vivendo (mínimo de ${RELATO_MIN_LENGTH} caracteres).` })
  @MaxLength(MESSAGE_MAX_LENGTH, { message: `O relato pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.` })
  message: string;
}

export class FollowupDto {
  @Transform(trim)
  @IsString()
  @MinLength(3, { message: 'Escreva sua pergunta.' })
  @MaxLength(MESSAGE_MAX_LENGTH, { message: `A mensagem pode ter no máximo ${MESSAGE_MAX_LENGTH} caracteres.` })
  message: string;
}

export interface MessageDto {
  id: string;
  position: number;
  role: MessageRole;
  status: MessageStatus;
  stage: string | null;
  content: string | null;
  result: CounselingResult | null;
  createdAt: string;
}

export interface ConversationDetailDto {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: MessageDto[];
  messagesLeft: number;
  nextMode: 'relato' | 'acompanhamento';
  canSend: boolean;
  attribution: string;
}

export interface ConversationSummaryDto {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  status: MessageStatus;
  messageCount: number;
}

export interface ConversationListDto {
  conversations: ConversationSummaryDto[];
  limits: { dailyLimit: number; usedToday: number; maxMessagesPerConversation: number; paused: boolean };
}
