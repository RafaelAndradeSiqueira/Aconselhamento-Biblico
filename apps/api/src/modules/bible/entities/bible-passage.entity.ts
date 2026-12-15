import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';
import { EMBEDDING_DIMENSIONS } from '../bible.constants.js';
import type { Relevance } from '../enrichment/enrichment.schema.js';
import type { ThemeSlug } from '../themes.js';

@Entity('bible_passages')
@Index('bible_passages_book_chapter_idx', ['bookCode', 'chapter'])
export class BiblePassage {
  @PrimaryColumn('varchar', { length: 30 })
  id: string;

  @Column('varchar', { name: 'translation_code', length: 20 })
  translationCode: string;

  @Column('varchar', { name: 'book_code', length: 3 })
  bookCode: string;

  @Column('smallint')
  chapter: number;

  @Column('smallint', { name: 'verse_start' })
  verseStart: number;

  @Column('smallint', { name: 'verse_end' })
  verseEnd: number;

  @Column('varchar', { length: 120 })
  title: string;

  @Column('text')
  summary: string;

  @Column('text', { array: true, default: () => "'{}'" })
  themes: ThemeSlug[];

  @Column('varchar', { length: 10 })
  relevance: Relevance;

  @Column('text', { name: 'interpretive_note', nullable: true })
  interpretiveNote: string | null;

  @Column('varchar', { name: 'enrichment_source', length: 200 })
  enrichmentSource: string;

  @Column('varchar', { name: 'prompt_version', length: 30 })
  promptVersion: string;

  @Column('vector', { length: EMBEDDING_DIMENSIONS, nullable: true })
  embedding: number[] | null;

  @Column('varchar', { name: 'embedding_model', length: 80, nullable: true })
  embeddingModel: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
