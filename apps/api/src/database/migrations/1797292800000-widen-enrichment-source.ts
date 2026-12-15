import type { MigrationInterface, QueryRunner } from 'typeorm';

export class WidenEnrichmentSource1797292800000 implements MigrationInterface {
  name = 'WidenEnrichmentSource1797292800000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE bible_passages ALTER COLUMN enrichment_source TYPE varchar(200)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE bible_passages ALTER COLUMN enrichment_source TYPE varchar(80) USING left(enrichment_source, 80)`);
  }
}
