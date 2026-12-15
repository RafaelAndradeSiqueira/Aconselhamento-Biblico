import { describe, expect, it } from 'vitest';
import { mergeBookEnrichment } from '../src/modules/bible/enrichment/enrichment-merge.js';
import type { BookEnrichment, ChapterEnrichment } from '../src/modules/bible/enrichment/enrichment.schema.js';

const chapter = (number: number): ChapterEnrichment => ({
  chapter: number,
  passages: [{ verseStart: 1, verseEnd: 3, title: 'Título', summary: 'Resumo suficientemente longo.', themes: [], relevance: 'baixa', interpretiveNote: null }],
});

const base = { book: 'PSA', translation: 'BLIVRE2018', source: 'subagentes', promptVersion: 'enrichment-v1', generatedAt: '2026-12-14' };

const pilot: BookEnrichment = { ...base, source: 'piloto', chapters: [chapter(23)] };

describe('mergeBookEnrichment', () => {
  it('junta piloto e partes em ordem de capítulo e registra as duas fontes', () => {
    const merged = mergeBookEnrichment({ ...base, existing: pilot, parts: [chapter(24), chapter(1)] });

    expect(merged.chapters.map((c) => c.chapter)).toEqual([1, 23, 24]);
    expect(merged.source).toBe('piloto + subagentes');
  });

  it('recusa parte diferente de um capítulo existente em vez de sobrescrever', () => {
    const changed = { ...chapter(23), passages: [{ ...chapter(23).passages[0]!, title: 'Outro título' }] };

    expect(() => mergeBookEnrichment({ ...base, existing: pilot, parts: [changed] })).toThrow(/PSA 23/);
  });

  it('é idempotente: rodar de novo com as mesmas partes não muda o arquivo', () => {
    const first = mergeBookEnrichment({ ...base, existing: pilot, parts: [chapter(24)] });
    const second = mergeBookEnrichment({ ...base, generatedAt: '2027-01-01', existing: first, parts: [chapter(24)] });

    expect(second).toEqual(first);
  });

  it('funciona sem arquivo existente', () => {
    const merged = mergeBookEnrichment({ ...base, existing: null, parts: [chapter(2), chapter(1)] });

    expect(merged.chapters.map((c) => c.chapter)).toEqual([1, 2]);
    expect(merged.source).toBe('subagentes');
  });
});
