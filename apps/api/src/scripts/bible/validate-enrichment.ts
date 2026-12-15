import { Logger } from '@nestjs/common';
import { loadBook, loadEnrichments, loadIndex, verseCountsOf } from '../../modules/bible/files/bible-files.js';
import { validateBookEnrichment } from '../../modules/bible/enrichment/enrichment.schema.js';

const logger = new Logger('ValidateEnrichment');

const [dataDir] = process.argv.slice(2);

if (!dataDir) {
  logger.error('Uso: validate-enrichment <pasta-data-bible>');
  process.exit(1);
}

const index = loadIndex(dataDir);
const knownBooks = new Set(index.books.map((book) => book.code));
let failed = false;
let totalPassages = 0;

for (const { file, enrichment } of loadEnrichments(dataDir)) {
  if (!knownBooks.has(enrichment.book)) {
    logger.error(`✗ ${file}: livro ${enrichment.book} não existe no índice`);
    failed = true;
    continue;
  }

  const report = validateBookEnrichment(enrichment, verseCountsOf(loadBook(dataDir, enrichment.book)));
  const done = enrichment.chapters.length;
  const pending = report.missingChapters.length;

  totalPassages += report.passageCount;

  if (report.errors.length) {
    failed = true;
    logger.error(`✗ ${file}: ${report.errors.length} erro(s)\n  ${report.errors.join('\n  ')}`);
  } else {
    logger.log(
      `✓ ${file}: ${report.passageCount} passagens em ${done} capítulo(s)${pending ? ` · ${pending} capítulo(s) ainda sem enriquecimento` : ' · livro completo'}`,
    );
  }
}

logger.log(`Total: ${totalPassages} passagens`);
process.exit(failed ? 1 : 0);
