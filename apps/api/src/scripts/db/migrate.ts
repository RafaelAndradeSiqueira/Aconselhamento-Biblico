import { Logger } from '@nestjs/common';
import 'reflect-metadata';
import { parseEnv } from '../../config/env.js';
import { createDataSource } from '../../database/data-source.js';

const logger = new Logger('Migrate');

const dataSource = createDataSource(parseEnv().DATABASE_URL);

await dataSource.initialize();

try {
  const applied = await dataSource.runMigrations({ transaction: 'each' });

  logger.log(applied.length ? `Migrations aplicadas: ${applied.map((migration) => migration.name).join(', ')}` : 'Nenhuma migration pendente.');
} finally {
  await dataSource.destroy();
}
