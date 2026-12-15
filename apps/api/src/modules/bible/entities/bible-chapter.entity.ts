import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('bible_chapters')
export class BibleChapter {
  @PrimaryColumn('varchar', { name: 'translation_code', length: 20 })
  translationCode: string;

  @PrimaryColumn('varchar', { name: 'book_code', length: 3 })
  bookCode: string;

  @PrimaryColumn('smallint')
  chapter: number;

  @Column('text', { nullable: true })
  title: string | null;

  @Column('smallint', { name: 'verse_count' })
  verseCount: number;
}
