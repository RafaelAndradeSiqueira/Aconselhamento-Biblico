import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { bookEnrichmentSchema, type BookEnrichment, type ChapterVerseCounts } from '../enrichment/enrichment.schema.js';
import type { Testament } from '../book-catalog.js';
import type { ParsedBook } from '../usfm/usfm-parser.js';

export interface TranslationInfo {
  code: string;
  name: string;
  license: string;
  attribution: string;
  sourceUrl: string;
}

export interface BookIndexEntry {
  code: string;
  name: string;
  abbreviation: string;
  testament: Testament;
  position: number;
  chapterCount: number;
  verseCount: number;
}

export interface BibleIndex {
  translation: TranslationInfo;
  books: BookIndexEntry[];
}

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

export const versesDir = (dataDir: string) => join(dataDir, 'verses');
export const enrichmentDir = (dataDir: string) => join(dataDir, 'enrichment');

export function loadIndex(dataDir: string): BibleIndex {
  return readJson<BibleIndex>(join(dataDir, 'index.json'));
}

export function loadBook(dataDir: string, code: string): ParsedBook {
  return readJson<ParsedBook>(join(versesDir(dataDir), `${code}.json`));
}

export function verseCountsOf(book: ParsedBook): ChapterVerseCounts {
  return new Map(book.chapters.map((chapter) => [chapter.number, chapter.verses.at(-1)?.number ?? 0]));
}

export function loadEnrichments(dataDir: string): Array<{ file: string; enrichment: BookEnrichment }> {
  const dir = enrichmentDir(dataDir);

  if (!existsSync(dir)) return [];

  return readdirSync(dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const parsed = bookEnrichmentSchema.safeParse(readJson<unknown>(join(dir, file)));

      if (!parsed.success) {
        const issues = parsed.error.issues
          .slice(0, 10)
          .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
          .join('; ');

        throw new Error(`${file}: schema inválido: ${issues}`);
      }

      return { file, enrichment: parsed.data };
    });
}
