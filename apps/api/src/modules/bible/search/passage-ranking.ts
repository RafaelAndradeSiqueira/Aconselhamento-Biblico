import type { Relevance } from '../enrichment/enrichment.schema.js';
import { THEMES, type ThemeSlug } from '../themes.js';

export const SEARCH_CANDIDATES = 40;
export const SEARCH_LIMIT = 8;
export const THEME_BONUS = 0.05;

export const SEARCHABLE_RELEVANCE = ['alta', 'media'] as const;

export interface RankingOptions {
  limit?: number;
  maxPerBook?: number;
  altaBonus?: number;
}

export const DEFAULT_RANKING: Required<RankingOptions> = { limit: SEARCH_LIMIT, maxPerBook: 3, altaBonus: 0.03 };

export function passageEmbeddingText(passage: { title: string; summary: string; themes: ThemeSlug[] }): string {
  const themes = passage.themes.map((slug) => THEMES[slug]).join(', ');

  return themes ? `${passage.title}. ${passage.summary} Temas: ${themes}.` : `${passage.title}. ${passage.summary}`;
}

export interface RankablePassage {
  book: string;
  themes: ThemeSlug[];
  relevance: Relevance;
  similarity: number;
}

export interface RankedPassage<T> {
  passage: T;
  similarity: number;
  sharedThemes: ThemeSlug[];
  score: number;
}

export function rankPassages<T extends RankablePassage>(candidates: T[], queryThemes: ThemeSlug[], options: RankingOptions = {}): Array<RankedPassage<T>> {
  const { limit, maxPerBook, altaBonus } = { ...DEFAULT_RANKING, ...options };
  const wanted = new Set(queryThemes);
  const perBook = new Map<string, number>();
  const ranked: Array<RankedPassage<T>> = [];

  const scored = candidates
    .map((passage) => {
      const sharedThemes = passage.themes.filter((theme) => wanted.has(theme));
      const score = passage.similarity + THEME_BONUS * sharedThemes.length + (passage.relevance === 'alta' ? altaBonus : 0);

      return { passage, similarity: passage.similarity, sharedThemes, score };
    })
    .sort((a, b) => b.score - a.score || b.similarity - a.similarity);

  for (const item of scored) {
    const used = perBook.get(item.passage.book) ?? 0;

    if (used >= maxPerBook) continue;
    perBook.set(item.passage.book, used + 1);
    ranked.push(item);
    if (ranked.length >= limit) break;
  }

  return ranked;
}
