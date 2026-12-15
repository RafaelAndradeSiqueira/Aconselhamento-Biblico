import { z } from 'zod';
import { THEME_SLUGS } from '../themes.js';

export const RELEVANCE_LEVELS = ['alta', 'media', 'baixa', 'nenhuma'] as const;

export type Relevance = (typeof RELEVANCE_LEVELS)[number];

export const passageEnrichmentSchema = z.object({
  verseStart: z.number().int().min(1),
  verseEnd: z.number().int().min(1),
  title: z.string().trim().min(3).max(80),
  summary: z.string().trim().min(20).max(600),
  themes: z.array(z.enum(THEME_SLUGS)).max(3),
  relevance: z.enum(RELEVANCE_LEVELS),
  interpretiveNote: z.string().trim().min(10).max(500).nullable(),
});

export const chapterEnrichmentSchema = z.object({
  chapter: z.number().int().min(1),
  passages: z.array(passageEnrichmentSchema).min(1),
});

export const bookEnrichmentSchema = z.object({
  book: z.string().regex(/^[1-3A-Z]{3}$/),
  translation: z.string().min(1),
  source: z.string().min(1),
  promptVersion: z.string().min(1),
  generatedAt: z.string().min(1),
  chapters: z.array(chapterEnrichmentSchema).min(1),
});

export type PassageEnrichment = z.infer<typeof passageEnrichmentSchema>;
export type ChapterEnrichment = z.infer<typeof chapterEnrichmentSchema>;
export type BookEnrichment = z.infer<typeof bookEnrichmentSchema>;

export type ChapterVerseCounts = ReadonlyMap<number, number>;

export interface EnrichmentReport {
  errors: string[];
  missingChapters: number[];
  passageCount: number;
}

export function validateBookEnrichment(enrichment: BookEnrichment, verseCounts: ChapterVerseCounts): EnrichmentReport {
  const errors: string[] = [];
  const seen = new Set<number>();
  let passageCount = 0;

  for (const { chapter, passages } of enrichment.chapters) {
    const where = `${enrichment.book} ${chapter}`;
    const lastVerse = verseCounts.get(chapter);

    if (lastVerse === undefined) {
      errors.push(`${where}: capítulo não existe no livro`);
      continue;
    }

    if (seen.has(chapter)) errors.push(`${where}: capítulo repetido`);
    seen.add(chapter);

    let expectedStart = 1;

    for (const passage of passages) {
      const range = `${where}:${passage.verseStart}-${passage.verseEnd}`;

      passageCount += 1;
      if (passage.verseStart !== expectedStart) errors.push(`${range}: deveria começar no versículo ${expectedStart} (buraco ou sobreposição)`);
      if (passage.verseEnd < passage.verseStart) errors.push(`${range}: fim antes do início`);
      if (passage.verseEnd > lastVerse) errors.push(`${range}: passa do último versículo (${lastVerse})`);

      if ((passage.relevance === 'alta' || passage.relevance === 'media') && passage.themes.length === 0) {
        errors.push(`${range}: relevância "${passage.relevance}" exige ao menos um tema`);
      }

      expectedStart = passage.verseEnd + 1;
    }

    if (expectedStart !== lastVerse + 1) errors.push(`${where}: passagens terminam no versículo ${expectedStart - 1}, mas o capítulo vai até ${lastVerse}`);
  }

  const missingChapters = [...verseCounts.keys()].filter((chapter) => !seen.has(chapter)).sort((a, b) => a - b);

  return { errors, missingChapters, passageCount };
}
