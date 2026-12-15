import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { parseEnv } from '../../config/env.js';
import { createDataSource } from '../../database/data-source.js';

const logger = new Logger('Promote');

const email = process.argv
  .slice(2)
  .find((arg) => !arg.startsWith('--'))
  ?.trim()
  .toLowerCase();
const demote = process.argv.includes('--demote');

if (!email) {
  logger.error('Uso: corepack pnpm users:promote <email> [--demote]');
  process.exit(1);
}

const dataSource = await createDataSource(parseEnv().DATABASE_URL).initialize();
const result = (await dataSource.query(`UPDATE users SET role = $2, updated_at = now() WHERE email = $1 RETURNING id`, [email, demote ? 'user' : 'admin'])) as [
  unknown[],
  number,
];

logger.log(result[1] ? `${email} agora é ${demote ? 'usuário comum' : 'administrador'}.` : `Nenhum usuário com o e-mail ${email}.`);
await dataSource.destroy();
