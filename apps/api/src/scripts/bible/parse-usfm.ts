import { Logger } from '@nestjs/common';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_TRANSLATION_CODE } from '../../modules/bible/bible.constants.js';
import { bookPosition, CANONICAL_ORDER, testamentOf } from '../../modules/bible/book-catalog.js';
import { versesDir, type BibleIndex } from '../../modules/bible/files/bible-files.js';
import { findStructuralIssues, parseUsfmBook, type ParsedBook } from '../../modules/bible/usfm/usfm-parser.js';

const logger = new Logger('ParseUsfm');

const [inputDir, outputDir] = process.argv.slice(2);

if (!inputDir || !outputDir) {
  logger.error('Uso: parse-usfm <pasta-usfm> <pasta-saida>');
  process.exit(1);
}

const books: ParsedBook[] = readdirSync(inputDir)
  .filter((file) => file.endsWith('.usfm'))
  .map((file) => parseUsfmBook(readFileSync(join(inputDir, file), 'utf8')))
  .filter((book) => CANONICAL_ORDER.includes(book.code))
  .sort((a, b) => bookPosition(a.code) - bookPosition(b.code));

mkdirSync(versesDir(outputDir), { recursive: true });

const KNOWN_SOURCE_GAPS: Record<string, string> = {
  'MRK 5:19 ausente': 'o texto do v. 19 está unido ao v. 18 na fonte',
  'ACT 28:29 ausente': 'a fonte traz apenas uma nota de rodapé, sem texto',
};

const allIssues = books.flatMap(findStructuralIssues);
const issues = allIssues.filter((issue) => !(issue in KNOWN_SOURCE_GAPS));

for (const issue of allIssues.filter((issue) => issue in KNOWN_SOURCE_GAPS)) logger.log(`Lacuna conhecida: ${issue} (${KNOWN_SOURCE_GAPS[issue]})`);

for (const book of books) writeFileSync(join(versesDir(outputDir), `${book.code}.json`), `${JSON.stringify(book, null, 1)}\n`);

const index: BibleIndex = {
  translation: {
    code: DEFAULT_TRANSLATION_CODE,
    name: 'Bíblia Livre',
    license: 'CC BY 3.0 BR',
    attribution: 'Bíblia Livre, Copyright © Diego Santos, Mario Sérgio e Marco Teles (2018). Licença Creative Commons Atribuição 3.0 Brasil.',
    sourceUrl: 'https://ebible.org/find/details.php?id=porbr2018',
  },
  books: books.map((book) => ({
    code: book.code,
    name: book.name,
    abbreviation: book.abbreviation,
    testament: testamentOf(book.code),
    position: bookPosition(book.code),
    chapterCount: book.chapters.length,
    verseCount: book.chapters.reduce((total, chapter) => total + chapter.verses.length, 0),
  })),
};

writeFileSync(join(outputDir, 'index.json'), `${JSON.stringify(index, null, 2)}\n`);

const verseTotal = index.books.reduce((total, book) => total + book.verseCount, 0);
const chapterTotal = index.books.reduce((total, book) => total + book.chapterCount, 0);

logger.log(`Livros: ${books.length} · capítulos: ${chapterTotal} · versículos: ${verseTotal}`);
logger.log(issues.length ? `Problemas estruturais (${issues.length}):\n  ${issues.slice(0, 30).join('\n  ')}` : 'Nenhum problema estrutural.');
