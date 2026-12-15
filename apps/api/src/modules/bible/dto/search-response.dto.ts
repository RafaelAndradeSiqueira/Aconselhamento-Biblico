import type { Relevance } from '../enrichment/enrichment.schema.js';
import type { ThemeSlug } from '../themes.js';

export class PassageSearchResultDto {
  id: string;
  reference: string;
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  title: string;
  summary: string;
  themes: ThemeSlug[];
  relevance: Relevance;
  interpretiveNote: string | null;
  similarity: number;
  sharedThemes: ThemeSlug[];
  score: number;
}

export class SearchResponseDto {
  embeddingModel: string;
  results: PassageSearchResultDto[];
}
