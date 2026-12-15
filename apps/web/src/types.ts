export interface Me {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface VerseText {
  number: number;
  text: string;
}

export interface CitationView {
  passageId: string;
  reference: string;
  verseStart: number;
  verseEnd: number;
  why: string | null;
  verses: VerseText[];
}

export type CounselingResult =
  | { kind: 'counsel'; understanding: string; guidance: string; citations: CitationView[]; application: string; encouragement: string }
  | { kind: 'followup'; answer: string; citations: CitationView[] }
  | { kind: 'crisis'; text: string; verse: CitationView | null }
  | { kind: 'off_topic'; text: string }
  | { kind: 'fallback'; text: string };

export type Stage = 'triagem' | 'entendendo' | 'buscando' | 'escrevendo' | 'conferindo';

export interface MessageView {
  id: string;
  position: number;
  role: 'user' | 'assistant';
  status: 'processing' | 'done' | 'error';
  stage: Stage | null;
  content: string | null;
  result: CounselingResult | null;
  createdAt: string;
}

export interface ConversationDetail {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: MessageView[];
  messagesLeft: number;
  nextMode: 'relato' | 'acompanhamento';
  canSend: boolean;
  attribution: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  status: 'processing' | 'done' | 'error';
  messageCount: number;
}

export interface ConversationList {
  conversations: ConversationSummary[];
  limits: { dailyLimit: number; usedToday: number; maxMessagesPerConversation: number; paused: boolean };
}

export interface Chapter {
  translation: string;
  book: string;
  bookName: string;
  chapter: number;
  title: string | null;
  verses: VerseText[];
  attribution: string;
}

export interface PublicConfig {
  termsVersion: string;
  dailyConversationLimit: number;
  maxMessagesPerConversation: number;
  contactEmail: string;
}

export interface AdminOverview {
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

export interface ModelOption {
  id: string;
  name: string;
  inputPerMTok: number;
  outputPerMTok: number;
  isDefault: boolean;
}

export interface AdminUser {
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

export interface AdminUsersPage {
  users: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}
