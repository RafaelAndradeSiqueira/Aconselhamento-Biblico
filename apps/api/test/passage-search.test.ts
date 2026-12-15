import { describe, expect, it, vi } from 'vitest';
import { OpenRouterEmbeddingProvider } from '../src/ai/embeddings/embedding.provider.js';
import type { Relevance } from '../src/modules/bible/enrichment/enrichment.schema.js';
import { passageEmbeddingText, rankPassages, THEME_BONUS } from '../src/modules/bible/search/passage-ranking.js';
import type { ThemeSlug } from '../src/modules/bible/themes.js';

const config = {
  apiKey: 'chave-de-teste',
  baseURL: 'https://example.test/api/v1/',
  model: 'openai/text-embedding-3-small',
  dimensions: 3,
  appTitle: 'Teste',
  httpReferer: '',
  timeoutMs: 1_000,
};

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('OpenRouterEmbeddingProvider', () => {
  it('envia os textos em lote e devolve os vetores na ordem dos textos', async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        data: [
          { index: 1, embedding: [0, 1, 0] },
          { index: 0, embedding: [1, 0, 0] },
        ],
      }),
    );
    const provider = new OpenRouterEmbeddingProvider(config, fetchFn as unknown as typeof fetch);

    await expect(provider.embed(['a', 'b'])).resolves.toEqual([
      [1, 0, 0],
      [0, 1, 0],
    ]);

    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];

    expect(url).toBe('https://example.test/api/v1/embeddings');
    expect(JSON.parse(init.body as string)).toMatchObject({ model: config.model, input: ['a', 'b'], dimensions: 3 });
  });

  it('recusa dimensão errada, quantidade errada e erro HTTP', async () => {
    const respond = (response: Response) => new OpenRouterEmbeddingProvider(config, (async () => response) as unknown as typeof fetch);

    await expect(respond(jsonResponse({ data: [{ index: 0, embedding: [1, 0] }] })).embed(['a'])).rejects.toThrow(/dimensão/);
    await expect(respond(jsonResponse({ data: [] })).embed(['a'])).rejects.toThrow(/0 vetores para 1/);
    await expect(respond(jsonResponse({}, 401)).embed(['a'])).rejects.toThrow(/HTTP 401/);
  });

  it('não chama a API sem textos e falha claramente sem chave', async () => {
    const fetchFn = vi.fn();

    await expect(new OpenRouterEmbeddingProvider(config, fetchFn as unknown as typeof fetch).embed([])).resolves.toEqual([]);
    await expect(new OpenRouterEmbeddingProvider({ ...config, apiKey: '' }, fetchFn as unknown as typeof fetch).embed(['a'])).rejects.toThrow(
      /OPENROUTER_API_KEY/,
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('rankPassages (R5)', () => {
  const passage = (id: string, similarity: number, extra: Partial<{ book: string; themes: ThemeSlug[]; relevance: Relevance }> = {}) => ({
    id,
    similarity,
    book: 'PSA',
    themes: [] as ThemeSlug[],
    relevance: 'media' as Relevance,
    ...extra,
  });

  it('dá bônus por tema em comum e reordena', () => {
    const ranked = rankPassages([passage('A', 0.6, { themes: ['fe'] }), passage('B', 0.58, { themes: ['ansiedade', 'fe'] })], ['ansiedade'], { altaBonus: 0 });

    expect(ranked.map((item) => item.passage.id)).toEqual(['B', 'A']);
    expect(ranked[0]).toMatchObject({ sharedThemes: ['ansiedade'], score: 0.58 + THEME_BONUS });
  });

  it('dá bônus à relevância alta', () => {
    const ranked = rankPassages([passage('A', 0.6), passage('B', 0.59, { relevance: 'alta' })], [], { altaBonus: 0.03 });

    expect(ranked.map((item) => item.passage.id)).toEqual(['B', 'A']);
  });

  it('limita passagens por livro e respeita o limite total', () => {
    const candidates = [
      ...Array.from({ length: 6 }, (_, index) => passage(`JOB${index}`, 0.9 - index / 100, { book: 'JOB' })),
      ...Array.from({ length: 10 }, (_, index) => passage(`X${index}`, 0.5 - index / 100, { book: `B${index}` })),
    ];
    const ranked = rankPassages(candidates, [], { maxPerBook: 2, limit: 8 });

    expect(ranked).toHaveLength(8);
    expect(ranked.filter((item) => item.passage.book === 'JOB')).toHaveLength(2);
    expect(ranked[0]?.passage.id).toBe('JOB0');
  });
});

describe('passageEmbeddingText', () => {
  it('usa título, resumo e o nome dos temas', () => {
    expect(passageEmbeddingText({ title: 'Não andem ansiosos', summary: 'Resumo.', themes: ['ansiedade'] })).toBe(
      'Não andem ansiosos. Resumo. Temas: Ansiedade e preocupação.',
    );
    expect(passageEmbeddingText({ title: 'Saudação', summary: 'Resumo.', themes: [] })).toBe('Saudação. Resumo.');
  });
});
