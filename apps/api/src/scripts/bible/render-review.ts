import { Logger } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { loadBook, loadEnrichments, loadIndex } from '../../modules/bible/files/bible-files.js';
import type { PassageEnrichment } from '../../modules/bible/enrichment/enrichment.schema.js';
import { passageId } from '../../modules/bible/bible.constants.js';
import { THEMES } from '../../modules/bible/themes.js';

const logger = new Logger('RenderReview');

interface Entry {
  id: string;
  bookName: string;
  chapter: number;
  passage: PassageEnrichment;
  text: string;
}

const args = process.argv.slice(2);
const sampleFlag = args.indexOf('--sample');
const sampleSize = sampleFlag >= 0 ? Number(args.splice(sampleFlag, 2)[1]) : null;
const [dataDir, outputFile, ...onlyBooks] = args;

if (!dataDir || !outputFile || (sampleSize !== null && !(sampleSize > 0))) {
  logger.error('Uso: render-review <pasta-data-bible> <arquivo-saida.md> [--sample N] [LIVRO...]');
  process.exit(1);
}

const index = loadIndex(dataDir);
const nameOf = new Map(index.books.map((book) => [book.code, book.name]));
const entries: Entry[] = [];

for (const { enrichment } of loadEnrichments(dataDir)) {
  if (onlyBooks.length && !onlyBooks.includes(enrichment.book)) continue;

  const book = loadBook(dataDir, enrichment.book);

  for (const { chapter, passages } of enrichment.chapters) {
    const verses = book.chapters.find((c) => c.number === chapter)?.verses ?? [];

    for (const passage of passages) {
      entries.push({
        id: passageId(enrichment.book, chapter, passage.verseStart, passage.verseEnd),
        bookName: nameOf.get(enrichment.book) ?? enrichment.book,
        chapter,
        passage,
        text: verses
          .filter((verse) => verse.number >= passage.verseStart && verse.number <= passage.verseEnd)
          .map((verse) => `<sup>${verse.number}</sup> ${verse.text}`)
          .join(' '),
      });
    }
  }
}

const stableOrder = (entry: Entry) => createHash('sha256').update(entry.id).digest('hex');

function sample(all: Entry[], size: number): Entry[] {
  const pick = (levels: string[], count: number) =>
    all
      .filter((entry) => levels.includes(entry.passage.relevance))
      .sort((a, b) => stableOrder(a).localeCompare(stableOrder(b)))
      .slice(0, count);
  const useful = Math.ceil(size / 2);

  return [...pick(['alta', 'media'], useful), ...pick(['baixa', 'nenhuma'], size - useful)];
}

const selected = sampleSize ? sample(entries, sampleSize) : entries;
const lines: string[] = [
  sampleSize ? '# Revisão do enriquecimento (amostra)' : '# Revisão do enriquecimento',
  '',
  `Tradução: ${index.translation.name} (${index.translation.license}). ${selected.length} de ${entries.length} passagens.`,
  '',
  'Para cada passagem, confira: o resumo é fiel ao texto e ao contexto? Os temas são centrais? A relevância faz sentido? A nota evita um uso errado do texto?',
  '',
];

for (const entry of selected) {
  const { passage } = entry;

  lines.push(
    `### ${entry.bookName} ${entry.chapter}.${passage.verseStart}-${passage.verseEnd}: ${passage.title}`,
    '',
    `> ${entry.text}`,
    '',
    `- **Resumo:** ${passage.summary}`,
    `- **Temas:** ${passage.themes.map((slug) => THEMES[slug]).join(', ') || '—'}`,
    `- **Relevância:** ${passage.relevance}`,
    `- **Nota interpretativa:** ${passage.interpretiveNote ?? '—'}`,
    '',
  );
}

writeFileSync(outputFile, `${lines.join('\n')}\n`);
logger.log(`Revisão gerada em ${outputFile} (${selected.length} passagens)`);
