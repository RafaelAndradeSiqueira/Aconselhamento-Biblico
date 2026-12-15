import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UserLlmModel1797465600000 implements MigrationInterface {
  name = 'UserLlmModel1797465600000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE users ADD COLUMN llm_model varchar(200)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE users DROP COLUMN llm_model`);
  }
}
