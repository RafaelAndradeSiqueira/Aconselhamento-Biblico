import { Column, Entity, PrimaryColumn } from 'typeorm';
import type { Testament } from '../book-catalog.js';

@Entity('bible_books')
export class BibleBook {
  @PrimaryColumn('varchar', { length: 3 })
  code: string;

  @Column('varchar', { length: 60 })
  name: string;

  @Column('varchar', { length: 10 })
  abbreviation: string;

  @Column('varchar', { length: 2 })
  testament: Testament;

  @Column('smallint', { unique: true })
  position: number;

  @Column('smallint', { name: 'chapter_count' })
  chapterCount: number;
}
