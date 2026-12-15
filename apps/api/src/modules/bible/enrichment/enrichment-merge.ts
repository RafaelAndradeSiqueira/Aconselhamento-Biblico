import { isDeepStrictEqual } from 'node:util';
import type { BookEnrichment, ChapterEnrichment } from './enrichment.schema.js';

export interface MergeInput {
  book: string;
  translation: string;
  source: string;
  promptVersion: string;
  generatedAt: string;
  existing: BookEnrichment | null;
  parts: ChapterEnrichment[];
}

const SOURCE_SEPARATOR = ' + ';

export function mergeBookEnrichment(input: MergeInput): BookEnrichment {
  const byChapter = new Map<number, ChapterEnrichment>();
  let added = 0;

  for (const chapter of input.existing?.chapters ?? []) byChapter.set(chapter.chapter, chapter);

  for (const chapter of input.parts) {
    const current = byChapter.get(chapter.chapter);

    if (current && isDeepStrictEqual(current, chapter)) continue;
    if (current) throw new Error(`${input.book} ${chapter.chapter}: a parte difere do capítulo já existente no arquivo do livro`);

    byChapter.set(chapter.chapter, chapter);
    added++;
  }

  const sources = new Set(input.existing?.source.split(SOURCE_SEPARATOR) ?? []);

  if (added) sources.add(input.source);

  return {
    book: input.book,
    translation: input.translation,
    source: [...sources].join(SOURCE_SEPARATOR),
    promptVersion: input.promptVersion,
    generatedAt: added || !input.existing ? input.generatedAt : input.existing.generatedAt,
    chapters: [...byChapter.values()].sort((a, b) => a.chapter - b.chapter),
  };
}
