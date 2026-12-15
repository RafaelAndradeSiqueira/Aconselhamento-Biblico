import { Logger } from '@nestjs/common';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENRICHMENT_PROMPT_VERSION } from '../../ai/prompts/passage-enrichment.prompt.js';
import { enrichmentDir, loadBook, loadIndex, verseCountsOf } from '../../modules/bible/files/bible-files.js';
import { mergeBookEnrichment } from '../../modules/bible/enrichment/enrichment-merge.js';
import {
  bookEnrichmentSchema,
  chapterEnrichmentSchema,
  validateBookEnrichment,
  type BookEnrichment,
  type ChapterEnrichment,
} from '../../modules/bible/enrichment/enrichment.schema.js';

const logger = new Logger('EnrichmentParts');

const DATA_DIR = fileURLToPath(new URL('../../../../../data/bible', import.meta.url));
const PARTS_SOURCE = 'claude-opus-5-5 (Claude Desktop, subagentes)';
const partsDir = (book: string) => join(enrichmentDir(DATA_DIR), '_parts', book);
const bookFile = (book: string) => join(enrichmentDir(DATA_DIR), `${book}.json`);

function readParts(book: string, include: (chapter: number) => boolean = () => true): { parts: ChapterEnrichment[]; errors: string[] } {
  const dir = partsDir(book);
  const parts: ChapterEnrichment[] = [];
  const errors: string[] = [];

  if (!existsSync(dir)) return { parts, errors };

  for (const file of readdirSync(dir)
    .filter((name) => name.endsWith('.json') && include(Number.parseInt(name, 10)))
    .sort()) {
    try {
      const parsed = chapterEnrichmentSchema.safeParse(JSON.parse(readFileSync(join(dir, file), 'utf8')));

      if (parsed.success) parts.push(parsed.data);
      else errors.push(`${book}/${file}: ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`);
    } catch (error) {
      errors.push(`${book}/${file}: JSON inválido (${(error as Error).message})`);
    }
  }

  return { parts, errors };
}

function readExisting(book: string): BookEnrichment | null {
  return existsSync(bookFile(book)) ? bookEnrichmentSchema.parse(JSON.parse(readFileSync(bookFile(book), 'utf8'))) : null;
}

const asBook = (book: string, chapters: ChapterEnrichment[]): BookEnrichment => ({
  book,
  translation: loadIndex(DATA_DIR).translation.code,
  source: PARTS_SOURCE,
  promptVersion: ENRICHMENT_PROMPT_VERSION,
  generatedAt: new Date().toISOString().slice(0, 10),
  chapters,
});

function show(book: string, from: number, to: number) {
  const data = loadBook(DATA_DIR, book);

  const lines: string[] = [];

  for (const chapter of data.chapters.filter((c) => c.number >= from && c.number <= to)) {
    const last = chapter.verses.at(-1)?.number ?? 0;

    lines.push(`\n## ${data.name} ${chapter.number} (último versículo: ${last})${chapter.title ? ` — título: ${chapter.title}` : ''}`);
    for (const verse of chapter.verses) lines.push(`${verse.number} ${verse.text}`);
  }

  process.stdout.write(`${lines.join('\n')}\n`);
}

function validate(book: string, from?: number, to?: number): boolean {
  const inRange = (chapter: number) => (from === undefined || chapter >= from) && (to === undefined || chapter <= to);
  const { parts, errors } = readParts(book, inRange);
  const counts = verseCountsOf(loadBook(DATA_DIR, book));
  const report = validateBookEnrichment(asBook(book, parts), counts);
  const existing = new Set(readExisting(book)?.chapters.map((c) => c.chapter) ?? []);
  const missing = report.missingChapters.filter((chapter) => inRange(chapter) && !existing.has(chapter));
  const duplicated = parts.filter((part) => existing.has(part.chapter)).map((part) => part.chapter);
  const all = [...errors, ...report.errors, ...duplicated.map((chapter) => `${book} ${chapter}: já existe no arquivo do livro (piloto); apague a parte`)];

  logger.log(`${book}: ${parts.length} parte(s), ${report.passageCount} passagens.`);
  if (missing.length) logger.log(`Capítulos ainda sem parte${from !== undefined ? ` no intervalo ${from}-${to ?? '…'}` : ''}: ${missing.join(', ')}`);
  logger.log(all.length ? `ERROS (${all.length}):\n  ${all.join('\n  ')}` : 'Sem erros.');

  return all.length === 0;
}

function status() {
  const index = loadIndex(DATA_DIR);
  let done = 0;
  let total = 0;

  for (const entry of index.books) {
    const chapters = new Set([...(readExisting(entry.code)?.chapters ?? []), ...readParts(entry.code).parts].map((c) => c.chapter));

    total += entry.chapterCount;
    done += chapters.size;
    if (chapters.size < entry.chapterCount) logger.log(`${entry.code}: ${chapters.size}/${entry.chapterCount}`);
  }

  logger.log(`Total: ${done}/${total} capítulos enriquecidos.`);
}

function merge() {
  const index = loadIndex(DATA_DIR);
  let failed = false;

  for (const entry of index.books) {
    const { parts, errors } = readParts(entry.code);

    if (!parts.length && !errors.length) continue;

    if (errors.length) {
      failed = true;
      logger.error(`✗ ${entry.code}: partes inválidas\n  ${errors.join('\n  ')}`);
      continue;
    }

    const merged = mergeBookEnrichment({ ...asBook(entry.code, parts), existing: readExisting(entry.code), parts });
    const report = validateBookEnrichment(merged, verseCountsOf(loadBook(DATA_DIR, entry.code)));

    if (report.errors.length) {
      failed = true;
      logger.error(`✗ ${entry.code}: ${report.errors.length} erro(s)\n  ${report.errors.join('\n  ')}`);
      continue;
    }

    mkdirSync(enrichmentDir(DATA_DIR), { recursive: true });
    writeFileSync(bookFile(entry.code), `${JSON.stringify(merged, null, 2)}\n`);
    logger.log(`✓ ${entry.code}: ${merged.chapters.length}/${entry.chapterCount} capítulos, ${report.passageCount} passagens`);
  }

  process.exitCode = failed ? 1 : 0;
}

const [command, book, fromArg, toArg] = process.argv.slice(2);
const from = fromArg ? Number(fromArg) : undefined;
const to = toArg ? Number(toArg) : from;

switch (command) {
  case 'show':
    if (!book || from === undefined) throw new Error('Uso: show <LIVRO> <de> [até]');
    show(book, from, to ?? from);
    break;
  case 'validate':
    if (!book) throw new Error('Uso: validate <LIVRO> [de] [até]');
    process.exitCode = validate(book, from, toArg ? Number(toArg) : undefined) ? 0 : 1;
    break;
  case 'status':
    status();
    break;
  case 'merge':
    merge();
    break;
  default:
    logger.error('Comandos: show | validate | status | merge');
    process.exitCode = 1;
}
