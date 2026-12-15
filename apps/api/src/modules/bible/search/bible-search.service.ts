import { Inject, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EMBEDDING_PROVIDER, type EmbeddingProvider } from '../../../ai/embeddings/embedding.provider.js';
import { DEFAULT_TRANSLATION_CODE } from '../bible.constants.js';
import type { SearchResponseDto } from '../dto/search-response.dto.js';
import type { Relevance } from '../enrichment/enrichment.schema.js';
import type { ThemeSlug } from '../themes.js';
import { DEFAULT_RANKING, rankPassages, SEARCH_CANDIDATES, SEARCHABLE_RELEVANCE, type RankablePassage, type RankingOptions } from './passage-ranking.js';

export interface SearchOptions {
  query: string;
  themes?: ThemeSlug[];
  limit?: number;
  ranking?: RankingOptions;
}

export interface PassageCandidate extends RankablePassage {
  id: string;
  bookName: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  title: string;
  summary: string;
  interpretiveNote: string | null;
}

interface CandidateRow {
  id: string;
  book_code: string;
  book_name: string;
  chapter: number;
  verse_start: number;
  verse_end: number;
  title: string;
  summary: string;
  themes: ThemeSlug[];
  relevance: Relevance;
  interpretive_note: string | null;
  similarity: number;
}

const CANDIDATES_SQL = `
  SELECT p.id, p.book_code, b.name AS book_name, p.chapter, p.verse_start, p.verse_end, p.title, p.summary,
         p.themes, p.relevance, p.interpretive_note, 1 - (p.embedding <=> $1::vector) AS similarity
    FROM bible_passages p
    JOIN bible_books b ON b.code = p.book_code
   WHERE p.embedding IS NOT NULL
     AND p.embedding_model = $2
     AND p.translation_code = $3
     AND p.relevance = ANY($4)
   ORDER BY p.embedding <=> $1::vector
   LIMIT $5`;

export const toVectorLiteral = (vector: number[]) => `[${vector.join(',')}]`;

@Injectable()
export class BibleSearchService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(EMBEDDING_PROVIDER) private readonly embeddings: EmbeddingProvider,
  ) {}

  async search({ query, themes = [], limit = DEFAULT_RANKING.limit, ranking }: SearchOptions): Promise<SearchResponseDto> {
    const candidates = await this.findCandidates(query, Math.max(SEARCH_CANDIDATES, limit));
    const ranked = rankPassages(candidates, themes, { ...ranking, limit });

    return {
      embeddingModel: this.embeddings.model,
      results: ranked.map(({ passage, similarity, sharedThemes, score }) => ({
        id: passage.id,
        reference: `${passage.bookName} ${passage.chapter}.${passage.verseStart}-${passage.verseEnd}`,
        book: passage.book,
        chapter: passage.chapter,
        verseStart: passage.verseStart,
        verseEnd: passage.verseEnd,
        title: passage.title,
        summary: passage.summary,
        themes: passage.themes,
        relevance: passage.relevance,
        interpretiveNote: passage.interpretiveNote,
        similarity: round(similarity),
        sharedThemes,
        score: round(score),
      })),
    };
  }

  async findCandidates(query: string, count = SEARCH_CANDIDATES): Promise<PassageCandidate[]> {
    const [vector] = await this.embeddings.embed([query]);

    if (!vector) throw new Error('Provedor de embeddings não devolveu vetor para a consulta');

    const rows = await this.dataSource.transaction(async (manager) => {
      await manager.query(`SET LOCAL hnsw.iterative_scan = relaxed_order`);
      await manager.query(`SET LOCAL hnsw.ef_search = 100`);

      return (await manager.query(CANDIDATES_SQL, [
        toVectorLiteral(vector),
        this.embeddings.model,
        DEFAULT_TRANSLATION_CODE,
        SEARCHABLE_RELEVANCE,
        count,
      ])) as CandidateRow[];
    });

    return rows.map((row) => ({
      id: row.id,
      book: row.book_code,
      bookName: row.book_name,
      chapter: row.chapter,
      verseStart: row.verse_start,
      verseEnd: row.verse_end,
      title: row.title,
      summary: row.summary,
      themes: row.themes,
      relevance: row.relevance,
      interpretiveNote: row.interpretive_note,
      similarity: Number(row.similarity),
    }));
  }
}

const round = (value: number) => Math.round(value * 10_000) / 10_000;
