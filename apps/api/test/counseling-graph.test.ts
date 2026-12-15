import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import type { CounselAnswer } from '../src/ai/prompts/counsel.prompt.js';
import type { LlmClient } from '../src/ai/llm/llm.types.js';
import { buildCounselingGraph } from '../src/modules/counseling/graph/counseling.graph.js';
import type { CounselingDeps, CounselingResult } from '../src/modules/counseling/graph/counseling.state.js';
import { hasCrisisSignal } from '../src/modules/counseling/safety/crisis-signals.js';
import { buildAliasIndex, findBibleReferences } from '../src/modules/counseling/validation/bible-references.js';

const BOOKS = [
  { code: 'PHP', name: 'Filipenses', abbreviation: 'Fp' },
  { code: 'MAT', name: 'Mateus', abbreviation: 'Mt' },
  { code: 'JOB', name: 'Jó', abbreviation: 'Jo' },
  { code: 'JHN', name: 'João', abbreviation: 'Joao' },
  { code: '1JN', name: '1 João', abbreviation: '1Joao' },
  { code: 'HOS', name: 'Oseias', abbreviation: 'Os' },
  { code: 'PSA', name: 'Salmos', abbreviation: 'Sl' },
  { code: 'ROM', name: 'Romanos', abbreviation: 'Rm' },
];
const aliases = buildAliasIndex(BOOKS);

function scriptedLlm(script: Record<string, unknown[]>) {
  const calls: string[] = [];
  const llm: LlmClient = {
    model: 'falso',
    chat: async () => ({ content: '', usage: { inputTokens: 0, outputTokens: 0 } }),
    structured: async <S extends z.ZodType>(_messages: unknown, schema: S, name: string) => {
      calls.push(name);
      const next = script[name]?.shift();

      if (next instanceof Error) throw next;

      return { value: schema.parse(next) as z.infer<S>, usage: { inputTokens: 10, outputTokens: 5 } };
    },
  };

  return { llm, calls };
}

const understanding = {
  summary: 'A pessoa está ansiosa com dinheiro e trabalho.',
  needs: ['paz no meio da preocupação'],
  themes: ['ansiedade'],
  searchQuery: 'não andar ansioso; Deus supre as necessidades',
};

const searchResult = (id: string, book: string, chapter: number, verseStart: number, verseEnd: number) => ({
  id,
  reference: `${book} ${chapter}.${verseStart}-${verseEnd}`,
  book,
  chapter,
  verseStart,
  verseEnd,
  title: 'Título',
  summary: 'Resumo da passagem.',
  themes: ['ansiedade' as const],
  relevance: 'alta' as const,
  interpretiveNote: null,
  similarity: 0.8,
  sharedThemes: [],
  score: 0.85,
});

const deps = (llm: LlmClient): CounselingDeps => ({
  llm,
  search: async () => ({ results: [searchResult('PHP.4.4-9', 'PHP', 4, 4, 9), searchResult('MAT.6.25-34', 'MAT', 6, 25, 34)] }),
  verses: async (ranges) =>
    ranges.map((range) =>
      Array.from({ length: range.verseEnd - range.verseStart + 1 }, (_, index) => ({
        number: range.verseStart + index,
        text: `texto ${range.verseStart + index}`,
      })),
    ),
  aliases,
  bookName: (code) => BOOKS.find((book) => book.code === code)?.name ?? code,
});

const answer = (
  citations: CounselAnswer['citations'],
  guidance = 'Filipenses 4 lembra que podemos levar tudo a Deus em oração, com gratidão, e que a paz dele guarda o coração. '.repeat(2),
): CounselAnswer => ({
  understanding: 'Entendo que você está muito preocupado com as contas e com o futuro do seu trabalho.',
  guidance,
  citations,
  application: 'Separe um momento por dia para orar entregando cada preocupação, e converse com alguém de confiança da sua igreja.',
  encouragement: 'Deus conhece as suas necessidades e não abandona os seus.',
});

const VALID = { passageId: 'PHP.4.4-9', verseStart: 6, verseEnd: 7, why: 'Mostra como entregar a ansiedade a Deus em oração.' };
const INVALID = { passageId: 'ROM.8.28-28', verseStart: 28, verseEnd: 28, why: 'Passagem que não foi fornecida pela busca.' };

const run = async (message: string, script: Record<string, unknown[]>) => {
  const { llm, calls } = scriptedLlm(script);
  const state = await buildCounselingGraph(deps(llm)).invoke({ message });

  return { result: state.result as CounselingResult, calls, state };
};

describe('grafo de aconselhamento', () => {
  it('crise por regra: responde com o texto fixo e o versículo do banco, sem chamar a IA', async () => {
    const { result, calls } = await run('Não aguento mais, quero morrer.', {});

    expect(calls).toEqual([]);
    expect(result.kind).toBe('crisis');
    expect(result.kind === 'crisis' && result.text).toContain('188');
    expect(result.kind === 'crisis' && result.verse?.reference).toBe('Salmos 34.18');
  });

  it('crise pela triagem da IA', async () => {
    const { result } = await run('Tenho pensado em sumir para sempre.', { triagem: [{ category: 'crise', reason: 'possível ideação suicida' }] });

    expect(result.kind).toBe('crisis');
  });

  it('fora do tema', async () => {
    const { result, calls } = await run('Escreva um código em Python.', { triagem: [{ category: 'fora_do_tema', reason: 'pedido técnico' }] });

    expect(result.kind).toBe('off_topic');
    expect(calls).toEqual(['triagem']);
  });

  it('caminho feliz: 5 partes com texto oficial dos versículos citados', async () => {
    const { result, calls, state } = await run('Estou ansioso com as contas.', {
      triagem: [{ category: 'aconselhamento', reason: 'ansiedade financeira' }],
      entender: [understanding],
      aconselhamento: [answer([VALID])],
    });

    expect(calls).toEqual(['triagem', 'entender', 'aconselhamento']);
    expect(result.kind).toBe('counsel');
    if (result.kind !== 'counsel') return;
    expect(result.citations).toEqual([
      expect.objectContaining({
        reference: 'Filipenses 4.6-7',
        verses: [
          { number: 6, text: 'texto 6' },
          { number: 7, text: 'texto 7' },
        ],
      }),
    ]);
    expect(state.usage).toEqual({ inputTokens: 30, outputTokens: 15 });
  });

  it('citação inválida: tenta de novo com os erros e aceita a segunda resposta', async () => {
    const { result, calls, state } = await run('Estou ansioso com as contas.', {
      triagem: [{ category: 'aconselhamento', reason: 'ok' }],
      entender: [understanding],
      aconselhamento: [answer([INVALID]), answer([VALID])],
    });

    expect(calls.filter((name) => name === 'aconselhamento')).toHaveLength(2);
    expect(result.kind).toBe('counsel');
    expect(state.attempts).toBe(2);
  });

  it('última tentativa: remove só a citação inválida', async () => {
    const { result } = await run('Estou ansioso com as contas.', {
      triagem: [{ category: 'aconselhamento', reason: 'ok' }],
      entender: [understanding],
      aconselhamento: [answer([VALID, INVALID]), answer([VALID, INVALID])],
    });

    expect(result.kind === 'counsel' && result.citations.map((citation) => citation.passageId)).toEqual(['PHP.4.4-9']);
  });

  it('referência inventada no texto nas duas tentativas: resposta segura padrão', async () => {
    const invented = 'Como diz João 3.16, Deus amou o mundo de tal maneira que deu o seu Filho, e por isso você pode confiar. '.repeat(2);
    const { result } = await run('Estou ansioso com as contas.', {
      triagem: [{ category: 'aconselhamento', reason: 'ok' }],
      entender: [understanding],
      aconselhamento: [answer([VALID], invented), answer([VALID], invented)],
    });

    expect(result.kind).toBe('fallback');
  });

  it('falha da IA ao gerar duas vezes: resposta segura padrão', async () => {
    const { result } = await run('Estou ansioso com as contas.', {
      triagem: [{ category: 'aconselhamento', reason: 'ok' }],
      entender: [understanding],
      aconselhamento: [new Error('timeout'), new Error('timeout')],
    });

    expect(result.kind).toBe('fallback');
  });

  it('acompanhamento: usa o histórico, responde curto e aceita ficar sem citação', async () => {
    const { llm, calls } = scriptedLlm({
      triagem: [{ category: 'aconselhamento', reason: 'continuação' }],
      entender: [understanding],
      acompanhamento: [
        { answer: 'Faz sentido sentir isso. Comece contando a ela aos poucos, num momento calmo, e orem juntos pelo próximo passo.', citations: [] },
      ],
    });
    const state = await buildCounselingGraph(deps(llm)).invoke({
      message: 'E como eu conto para minha esposa?',
      history: [
        { role: 'user', content: 'Estou ansioso com as contas.' },
        { role: 'assistant', content: 'Aconselhamento anterior.' },
      ],
    });

    expect(calls).toEqual(['triagem', 'entender', 'acompanhamento']);
    expect(state.result).toMatchObject({ kind: 'followup', citations: [] });
  });

  it('acompanhamento com referência inventada nas duas tentativas: resposta segura padrão', async () => {
    const invented = { answer: 'Lembre-se de Romanos 8.28: Deus faz todas as coisas cooperarem para o bem dos que o amam.', citations: [] };
    const { llm } = scriptedLlm({
      triagem: [{ category: 'aconselhamento', reason: 'ok' }],
      entender: [understanding],
      acompanhamento: [invented, invented],
    });
    const state = await buildCounselingGraph(deps(llm)).invoke({ message: 'E agora?', history: [{ role: 'user', content: 'relato' }] });

    expect(state.result).toMatchObject({ kind: 'fallback' });
  });
});

describe('sinais de crise por regra', () => {
  it.each(['quero morrer', 'penso em suicídio', 'vou tirar minha vida', 'tenho me cortado... me cortar alivia', 'meu marido me bate'])(
    'detecta: %s',
    (text) => {
      expect(hasCrisisSignal(text)).toBe(true);
    },
  );

  it.each(['meu pai morreu semana passada', 'estou morrendo de cansaço no trabalho', 'tenho medo da morte'])('não confunde: %s', (text) => {
    expect(hasCrisisSignal(text)).toBe(false);
  });
});

describe('referências bíblicas no texto (R7)', () => {
  const refs = (text: string) => findBibleReferences(text, aliases).map(({ books, chapter, verse }) => ({ books, chapter, verse }));

  it('acha nome completo com capítulo e abreviação com versículo', () => {
    expect(refs('Leia Filipenses 4 e também Mt 6.25-34 e 1 João 1:9.')).toEqual([
      { books: ['PHP'], chapter: 4, verse: null },
      { books: ['MAT'], chapter: 6, verse: 25 },
      { books: ['1JN'], chapter: 1, verse: 9 },
    ]);
  });

  it('não confunde palavras comuns com abreviações', () => {
    expect(refs('Os 2 filhos dela e os 3 amigos chegaram.')).toEqual([]);
  });

  it('abreviação ambígua aponta para os dois livros', () => {
    expect(refs('Veja Jo 3.16')).toEqual([{ books: ['JOB', 'JHN'], chapter: 3, verse: 16 }]);
    expect(refs('Leia Jó 1 e 1Jo 4.18')).toEqual([
      { books: ['JOB'], chapter: 1, verse: null },
      { books: ['1JN'], chapter: 4, verse: 18 },
    ]);
  });
});
