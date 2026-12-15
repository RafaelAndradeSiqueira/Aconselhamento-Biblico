import { z } from 'zod';
import type { CounselAnswer } from '../../../ai/prompts/counsel.prompt.js';
import type { FollowupAnswer, HistoryTurn } from '../../../ai/prompts/followup.prompt.js';
import type { TriageOutput } from '../../../ai/prompts/triage.prompt.js';
import type { Understanding } from '../../../ai/prompts/understanding.prompt.js';
import type { LlmClient, Usage } from '../../../ai/llm/llm.types.js';
import type { PassageSearchResultDto } from '../../bible/dto/search-response.dto.js';
import type { ThemeSlug } from '../../bible/themes.js';
import type { buildAliasIndex } from '../validation/bible-references.js';

export const MAX_GENERATION_ATTEMPTS = 2;

export interface VerseText {
  number: number;
  text: string;
}

export interface VerseRange {
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
}

export interface RetrievedPassage extends VerseRange {
  id: string;
  reference: string;
  bookName: string;
  title: string;
  summary: string;
  interpretiveNote: string | null;
  verses: VerseText[];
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
  | {
      kind: 'counsel';
      understanding: string;
      guidance: string;
      citations: CitationView[];
      application: string;
      encouragement: string;
    }
  | { kind: 'followup'; answer: string; citations: CitationView[] }
  | { kind: 'crisis'; text: string; verse: CitationView | null }
  | { kind: 'off_topic' | 'fallback'; text: string };

export interface Triage extends TriageOutput {
  source: 'regra' | 'llm' | 'padrao';
}

export type Draft = { mode: 'counsel'; value: CounselAnswer } | { mode: 'followup'; value: FollowupAnswer };

export const CounselingStateSchema = z.object({
  message: z.string(),
  history: z.custom<HistoryTurn[]>().default(() => []),
  triage: z.custom<Triage | null>().default(null),
  understanding: z.custom<Understanding | null>().default(null),
  passages: z.custom<RetrievedPassage[]>().default(() => []),
  draft: z.custom<Draft | null>().default(null),
  validationErrors: z.array(z.string()).default(() => []),
  attempts: z.number().int().default(0),
  usage: z.custom<Usage>().default(() => ({ inputTokens: 0, outputTokens: 0 })),
  notes: z.array(z.string()).default(() => []),
  result: z.custom<CounselingResult | null>().default(null),
});

export type CounselingState = z.infer<typeof CounselingStateSchema>;
export type CounselingUpdate = Partial<CounselingState>;

export interface CounselingDeps {
  llm: LlmClient;
  search(options: { query: string; themes: ThemeSlug[] }): Promise<{ results: PassageSearchResultDto[] }>;
  verses(ranges: VerseRange[]): Promise<VerseText[][]>;
  aliases: ReturnType<typeof buildAliasIndex>;
  bookName(code: string): string;
}

export const addUsage = (current: Usage, more: Usage): Usage => ({
  inputTokens: current.inputTokens + more.inputTokens,
  outputTokens: current.outputTokens + more.outputTokens,
});

export const usageOfError = (error: unknown): Usage => (error as { usage?: Usage }).usage ?? { inputTokens: 0, outputTokens: 0 };

export const formatReference = (bookName: string, chapter: number, verseStart: number, verseEnd: number) =>
  verseStart === verseEnd ? `${bookName} ${chapter}.${verseStart}` : `${bookName} ${chapter}.${verseStart}-${verseEnd}`;
