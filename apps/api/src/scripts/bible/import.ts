import { Logger } from '@nestjs/common';
import 'reflect-metadata';
import { In } from 'typeorm';
import { parseEnv } from '../../config/env.js';
import { createDataSource } from '../../database/data-source.js';
import { passageId } from '../../modules/bible/bible.constants.js';
import { loadBook, loadEnrichments, loadIndex, verseCountsOf } from '../../modules/bible/files/bible-files.js';
import { validateBookEnrichment } from '../../modules/bible/enrichment/enrichment.schema.js';
import { BibleBook, BibleChapter, BiblePassage, BibleTranslation, BibleVerse } from '../../modules/bible/entities/index.js';

const logger = new Logger('Import');

const [dataDir] = process.argv.slice(2);

if (!dataDir) {
  logger.error('Uso: import <pasta-data-bible>');
  process.exit(1);
}

const CHUNK = 1000;
const chunks = <T>(items: T[]) => Array.from({ length: Math.ceil(items.length / CHUNK) }, (_, i) => items.slice(i * CHUNK, (i + 1) * CHUNK));

const index = loadIndex(dataDir);
const { code: translationCode } = index.translation;
const dataSource = createDataSource(parseEnv().DATABASE_URL);

await dataSource.initialize();

try {
  await dataSource.transaction(async (manager) => {
    await manager.upsert(BibleTranslation, index.translation, ['code']);
    await manager.upsert(
      BibleBook,
      index.books.map(({ code, name, abbreviation, testament, position, chapterCount }) => ({ code, name, abbreviation, testament, position, chapterCount })),
      ['code'],
    );

    let verseTotal = 0;

    for (const entry of index.books) {
      const book = loadBook(dataDir, entry.code);
      const chapterRows = book.chapters.map((chapter) => ({
        translationCode,
        bookCode: book.code,
        chapter: chapter.number,
        title: chapter.title,
        verseCount: chapter.verses.length,
      }));
      const verseRows = book.chapters.flatMap((chapter) =>
        chapter.verses.map((verse) => ({ translationCode, bookCode: book.code, chapter: chapter.number, verse: verse.number, text: verse.text })),
      );

      await manager.upsert(BibleChapter, chapterRows, ['translationCode', 'bookCode', 'chapter']);
      for (const rows of chunks(verseRows)) await manager.upsert(BibleVerse, rows, ['translationCode', 'bookCode', 'chapter', 'verse']);
      verseTotal += verseRows.length;
    }

    logger.log(`Tradução ${translationCode}: ${index.books.length} livros, ${verseTotal} versículos.`);

    let passageTotal = 0;

    for (const { file, enrichment } of loadEnrichments(dataDir)) {
      const report = validateBookEnrichment(enrichment, verseCountsOf(loadBook(dataDir, enrichment.book)));

      if (report.errors.length) throw new Error(`${file} tem erros de validação; rode pnpm bible:validate`);

      const rows = enrichment.chapters.flatMap(({ chapter, passages }) =>
        passages.map((passage) => ({
          id: passageId(enrichment.book, chapter, passage.verseStart, passage.verseEnd),
          translationCode: enrichment.translation,
          bookCode: enrichment.book,
          chapter,
          verseStart: passage.verseStart,
          verseEnd: passage.verseEnd,
          title: passage.title,
          summary: passage.summary,
          themes: passage.themes,
          relevance: passage.relevance,
          interpretiveNote: passage.interpretiveNote,
          enrichmentSource: enrichment.source,
          promptVersion: enrichment.promptVersion,
        })),
      );

      const chapters = enrichment.chapters.map(({ chapter }) => chapter);
      const existing = await manager.find(BiblePassage, {
        where: { bookCode: enrichment.book, chapter: In(chapters) },
        select: { id: true, title: true, summary: true, themes: true },
      });
      const existingById = new Map(existing.map((passage) => [passage.id, passage]));
      const newIds = new Set(rows.map((row) => row.id));
      const removed = existing.filter((passage) => !newIds.has(passage.id)).map((passage) => passage.id);

      if (removed.length) await manager.delete(BiblePassage, { id: In(removed) });

      const withEmbeddingState = rows.map((row) => {
        const previous = existingById.get(row.id);
        const unchanged = previous && previous.title === row.title && previous.summary === row.summary && previous.themes.join() === row.themes.join();

        return unchanged ? row : { ...row, embedding: null, embeddingModel: null };
      });

      for (const batch of chunks(withEmbeddingState)) await manager.upsert(BiblePassage, batch, ['id']);
      passageTotal += rows.length;
    }

    logger.log(`Passagens enriquecidas: ${passageTotal}.`);
  });
} finally {
  await dataSource.destroy();
}
