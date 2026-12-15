import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('bible_translations')
export class BibleTranslation {
  @PrimaryColumn('varchar', { length: 20 })
  code: string;

  @Column('varchar', { length: 120 })
  name: string;

  @Column('varchar', { length: 60 })
  license: string;

  @Column('text')
  attribution: string;

  @Column('varchar', { name: 'source_url', length: 300 })
  sourceUrl: string;
}
