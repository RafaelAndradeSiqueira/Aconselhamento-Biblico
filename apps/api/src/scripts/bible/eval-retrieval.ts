import { Logger } from '@nestjs/common';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../../app.module.js';
import { rankPassages, SEARCH_LIMIT, type RankingOptions } from '../../modules/bible/search/passage-ranking.js';
import { BibleSearchService, type PassageCandidate } from '../../modules/bible/search/bible-search.service.js';
import { RETRIEVAL_CASES, type RetrievalCase } from './retrieval-eval.cases.js';

const logger = new Logger('EvalRetrieval');

interface Variant {
  name: string;
  query: 'relato' | 'rewritten';
  ranking: RankingOptions;
}

const VARIANTS: Variant[] = [
  { name: 'A relato bruto, só tema', query: 'relato', ranking: { maxPerBook: Infinity, altaBonus: 0 } },
  { name: 'B reescrita, só tema', query: 'rewritten', ranking: { maxPerBook: Infinity, altaBonus: 0 } },
  { name: 'C reescrita + 2 por livro', query: 'rewritten', ranking: { maxPerBook: 2, altaBonus: 0 } },
  { name: 'D reescrita + 2 por livro + alta', query: 'rewritten', ranking: { maxPerBook: 2, altaBonus: 0.03 } },
  { name: 'E relato + 2 por livro + alta', query: 'relato', ranking: { maxPerBook: 2, altaBonus: 0.03 } },
  { name: 'F reescrita + 3 por livro + alta', query: 'rewritten', ranking: { maxPerBook: 3, altaBonus: 0.03 } },
  { name: 'G reescrita + alta, sem teto', query: 'rewritten', ranking: { maxPerBook: Infinity, altaBonus: 0.03 } },
];

function score(testCase: RetrievalCase, ids: string[]) {
  const expected = new Set(testCase.expected);
  const firstHit = ids.findIndex((id) => expected.has(id));
  const found = ids.filter((id) => expected.has(id)).length;

  return {
    hit: firstHit >= 0 ? 1 : 0,
    recall: found / Math.min(expected.size, SEARCH_LIMIT),
    mrr: firstHit >= 0 ? 1 / (firstHit + 1) : 0,
  };
}

const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });

Logger.overrideLogger(['error', 'warn', 'log']);

try {
  const search = app.get(BibleSearchService);
  const dataSource = app.get(DataSource);
  const existing = new Set(((await dataSource.query('SELECT id FROM bible_passages')) as Array<{ id: string }>).map((row) => row.id));
  const missing = RETRIEVAL_CASES.flatMap((testCase) => testCase.expected.filter((id) => !existing.has(id)).map((id) => `${testCase.id}: ${id}`));

  if (missing.length) throw new Error(`Passagens esperadas que não existem no banco:\n  ${missing.join('\n  ')}`);

  const candidates = new Map<string, PassageCandidate[]>();

  for (const testCase of RETRIEVAL_CASES) {
    candidates.set(`${testCase.id}:relato`, await search.findCandidates(testCase.relato));
    candidates.set(`${testCase.id}:rewritten`, await search.findCandidates(testCase.rewritten));
  }

  logger.log(`Casos: ${RETRIEVAL_CASES.length}\n`);
  logger.log('Variante                             acerto@8  recall@8  MRR    livros');

  const details: string[] = [];

  for (const variant of VARIANTS) {
    let hit = 0;
    let recall = 0;
    let mrr = 0;
    let books = 0;

    for (const testCase of RETRIEVAL_CASES) {
      const ranked = rankPassages(candidates.get(`${testCase.id}:${variant.query}`)!, testCase.themes, variant.ranking);
      const ids = ranked.map((item) => item.passage.id);
      const result = score(testCase, ids);

      hit += result.hit;
      recall += result.recall;
      mrr += result.mrr;
      books += new Set(ranked.map((item) => item.passage.book)).size;

      if (variant.name.startsWith('A') || variant.name.startsWith('D')) {
        details.push(
          `[${variant.name.slice(0, 1)}] ${testCase.id.padEnd(22)} ${result.hit ? '✓' : '✗'} ${ranked
            .slice(0, 4)
            .map((item) => `${item.passage.id}${testCase.expected.includes(item.passage.id) ? '*' : ''}`)
            .join(', ')}`,
        );
      }
    }

    const n = RETRIEVAL_CASES.length;
    const pct = (value: number) => `${Math.round((value / n) * 100)}%`.padStart(8);

    logger.log(`${variant.name.padEnd(36)} ${pct(hit)}  ${pct(recall)}  ${(mrr / n).toFixed(2)}   ${(books / n).toFixed(1)}`);
  }

  logger.log('\nTop 4 por caso (* = esperada):');
  for (const line of details) logger.log(line);
} finally {
  await app.close();
}
