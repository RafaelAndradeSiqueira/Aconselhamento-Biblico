import { Logger } from '@nestjs/common';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { EMBEDDING_PROVIDER, type EmbeddingProvider } from '../../ai/embeddings/embedding.provider.js';
import { AppModule } from '../../app.module.js';
import type { ThemeSlug } from '../../modules/bible/themes.js';
import { passageEmbeddingText } from '../../modules/bible/search/passage-ranking.js';
import { toVectorLiteral } from '../../modules/bible/search/bible-search.service.js';

const logger = new Logger('EmbedPassages');

const BATCH_SIZE = 64;

interface PendingRow {
  id: string;
  title: string;
  summary: string;
  themes: ThemeSlug[];
}

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });

Logger.overrideLogger(['error', 'warn', 'log']);

try {
  const dataSource = app.get(DataSource);
  const provider = app.get<EmbeddingProvider>(EMBEDDING_PROVIDER);
  const pending = (await dataSource.query(
    `SELECT id, title, summary, themes FROM bible_passages WHERE embedding IS NULL OR embedding_model IS DISTINCT FROM $1 ORDER BY id`,
    [provider.model],
  )) as PendingRow[];

  logger.log(`Modelo: ${provider.model} · passagens pendentes: ${pending.length}`);

  let chars = 0;

  for (let offset = 0; offset < pending.length; offset += BATCH_SIZE) {
    const batch = pending.slice(offset, offset + BATCH_SIZE);
    const texts = batch.map(passageEmbeddingText);
    const vectors = await provider.embed(texts);

    chars += texts.reduce((sum, text) => sum + text.length, 0);

    await dataSource.transaction(async (manager) => {
      for (const [index, row] of batch.entries()) {
        await manager.query(`UPDATE bible_passages SET embedding = $1::vector, embedding_model = $2 WHERE id = $3`, [
          toVectorLiteral(vectors[index]!),
          provider.model,
          row.id,
        ]);
      }
    });

    logger.log(`  ${Math.min(offset + BATCH_SIZE, pending.length)}/${pending.length}`);
  }

  logger.log(`Concluído. ~${Math.round(chars / 4).toLocaleString('pt-BR')} tokens enviados.`);
} finally {
  await app.close();
}
