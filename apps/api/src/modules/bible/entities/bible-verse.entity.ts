import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('bible_verses')
export class BibleVerse {
  @PrimaryColumn('varchar', { name: 'translation_code', length: 20 })
  translationCode: string;

  @PrimaryColumn('varchar', { name: 'book_code', length: 3 })
  bookCode: string;

  @PrimaryColumn('smallint')
  chapter: number;

  @PrimaryColumn('smallint')
  verse: number;

  @Column('text')
  text: string;
}
