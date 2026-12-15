import { describe, expect, it } from 'vitest';
import {
  bookEnrichmentSchema,
  validateBookEnrichment,
  type BookEnrichment,
  type PassageEnrichment,
} from '../src/modules/bible/enrichment/enrichment.schema.js';

const passage = (verseStart: number, verseEnd: number, over: Partial<PassageEnrichment> = {}): PassageEnrichment => ({
  verseStart,
  verseEnd,
  title: 'Título da passagem',
  summary: 'Resumo da passagem com tamanho suficiente.',
  themes: ['ansiedade'],
  relevance: 'alta',
  interpretiveNote: null,
  ...over,
});

const book = (chapters: BookEnrichment['chapters']): BookEnrichment => ({
  book: 'PHP',
  translation: 'BLIVRE2018',
  source: 'teste',
  promptVersion: 'enrichment-v1',
  generatedAt: '2026-12-14',
  chapters,
});

const verseCounts = new Map([
  [1, 10],
  [2, 8],
]);

describe('validateBookEnrichment', () => {
  it('aceita passagens contínuas que cobrem o capítulo e reporta capítulos pendentes', () => {
    const report = validateBookEnrichment(book([{ chapter: 1, passages: [passage(1, 4), passage(5, 10)] }]), verseCounts);

    expect(report).toEqual({ errors: [], missingChapters: [2], passageCount: 2 });
  });

  it('acusa buraco, sobreposição e cobertura incompleta', () => {
    const { errors } = validateBookEnrichment(book([{ chapter: 1, passages: [passage(1, 4), passage(6, 7), passage(7, 9)] }]), verseCounts);

    expect(errors).toEqual([
      'PHP 1:6-7: deveria começar no versículo 5 (buraco ou sobreposição)',
      'PHP 1:7-9: deveria começar no versículo 8 (buraco ou sobreposição)',
      'PHP 1: passagens terminam no versículo 9, mas o capítulo vai até 10',
    ]);
  });

  it('acusa faixa além do último versículo e capítulo inexistente', () => {
    const { errors } = validateBookEnrichment(
      book([
        { chapter: 2, passages: [passage(1, 9)] },
        { chapter: 3, passages: [passage(1, 2)] },
      ]),
      verseCounts,
    );

    expect(errors).toContain('PHP 2:1-9: passa do último versículo (8)');
    expect(errors).toContain('PHP 3: capítulo não existe no livro');
  });

  it('exige tema quando a relevância é alta ou média', () => {
    const { errors } = validateBookEnrichment(book([{ chapter: 2, passages: [passage(1, 8, { themes: [], relevance: 'media' })] }]), verseCounts);

    expect(errors).toEqual(['PHP 2:1-8: relevância "media" exige ao menos um tema']);
  });
});

describe('bookEnrichmentSchema', () => {
  it('rejeita tema fora do catálogo fechado', () => {
    const result = bookEnrichmentSchema.safeParse(book([{ chapter: 1, passages: [passage(1, 10, { themes: ['inventado' as never] })] }]));

    expect(result.success).toBe(false);
  });
});
