import type { MigrationInterface, QueryRunner } from 'typeorm';

export class InitBible1797206400000 implements MigrationInterface {
  name = 'InitBible1797206400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS vector`);

    await queryRunner.query(`
      CREATE TABLE bible_translations (
        code        varchar(20)  PRIMARY KEY,
        name        varchar(120) NOT NULL,
        license     varchar(60)  NOT NULL,
        attribution text         NOT NULL,
        source_url  varchar(300) NOT NULL
      )`);

    await queryRunner.query(`
      CREATE TABLE bible_books (
        code          varchar(3)  PRIMARY KEY,
        name          varchar(60) NOT NULL,
        abbreviation  varchar(10) NOT NULL,
        testament     varchar(2)  NOT NULL CHECK (testament IN ('OT', 'NT')),
        position      smallint    NOT NULL UNIQUE,
        chapter_count smallint    NOT NULL
      )`);

    await queryRunner.query(`
      CREATE TABLE bible_chapters (
        translation_code varchar(20) NOT NULL REFERENCES bible_translations (code),
        book_code        varchar(3)  NOT NULL REFERENCES bible_books (code),
        chapter          smallint    NOT NULL,
        title            text,
        verse_count      smallint    NOT NULL,
        PRIMARY KEY (translation_code, book_code, chapter)
      )`);

    await queryRunner.query(`
      CREATE TABLE bible_verses (
        translation_code varchar(20) NOT NULL,
        book_code        varchar(3)  NOT NULL,
        chapter          smallint    NOT NULL,
        verse            smallint    NOT NULL,
        text             text        NOT NULL,
        PRIMARY KEY (translation_code, book_code, chapter, verse),
        FOREIGN KEY (translation_code, book_code, chapter) REFERENCES bible_chapters (translation_code, book_code, chapter)
      )`);

    await queryRunner.query(`
      CREATE TABLE bible_passages (
        id                varchar(30)  PRIMARY KEY,
        translation_code  varchar(20)  NOT NULL REFERENCES bible_translations (code),
        book_code         varchar(3)   NOT NULL REFERENCES bible_books (code),
        chapter           smallint     NOT NULL,
        verse_start       smallint     NOT NULL,
        verse_end         smallint     NOT NULL,
        title             varchar(120) NOT NULL,
        summary           text         NOT NULL,
        themes            text[]       NOT NULL DEFAULT '{}',
        relevance         varchar(10)  NOT NULL CHECK (relevance IN ('alta', 'media', 'baixa', 'nenhuma')),
        interpretive_note text,
        enrichment_source varchar(80)  NOT NULL,
        prompt_version    varchar(30)  NOT NULL,
        embedding         vector(1536),
        embedding_model   varchar(80),
        created_at        timestamptz  NOT NULL DEFAULT now(),
        CHECK (verse_start <= verse_end)
      )`);

    await queryRunner.query(`CREATE INDEX bible_passages_book_chapter_idx ON bible_passages (book_code, chapter)`);
    await queryRunner.query(`CREATE INDEX bible_passages_embedding_idx ON bible_passages USING hnsw (embedding vector_cosine_ops)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS bible_passages`);
    await queryRunner.query(`DROP TABLE IF EXISTS bible_verses`);
    await queryRunner.query(`DROP TABLE IF EXISTS bible_chapters`);
    await queryRunner.query(`DROP TABLE IF EXISTS bible_books`);
    await queryRunner.query(`DROP TABLE IF EXISTS bible_translations`);
  }
}
