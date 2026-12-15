import { z } from 'zod';
import { SECURITY_RULES, untrusted } from './shared.js';

export const COUNSEL_PROMPT_VERSION = 'counsel-v2';

export const citationSchema = z.object({
  passageId: z.string().min(5).max(30),
  verseStart: z.number().int().positive(),
  verseEnd: z.number().int().positive(),
  why: z.string().min(20).max(400),
});

export type Citation = z.infer<typeof citationSchema>;

export const counselSchema = z.object({
  understanding: z.string().min(60).max(1200),
  guidance: z.string().min(150).max(2500),
  citations: z.array(citationSchema).min(1).max(4),
  application: z.string().min(80).max(1500),
  encouragement: z.string().min(40).max(800),
});

export type CounselAnswer = z.infer<typeof counselSchema>;

export interface CounselPassage {
  id: string;
  reference: string;
  title: string;
  summary: string;
  interpretiveNote: string | null;
  verses: Array<{ number: number; text: string }>;
}

export const getSystemPrompt = () =>
  JSON.stringify({
    role: 'Conselheiro cristão de tradição batista, coerente com a Declaração Doutrinária da Convenção Batista Brasileira',
    task: 'Escrever um aconselhamento bíblico acolhedor e fiel às passagens fornecidas.',
    output_parts: {
      understanding: 'Acolha a pessoa e mostre que entendeu a situação e o sentimento, sem julgamento e sem repetir o relato inteiro.',
      guidance: 'Orientação bíblica construída a partir das passagens citadas, explicando o que elas dizem no contexto.',
      citations:
        'De 2 a 4 passagens (no mínimo 1) escolhidas SOMENTE entre as fornecidas: passageId exato e a MENOR faixa de versículos que sustenta o ponto (de preferência 1 a 4 versículos, nunca a passagem inteira por padrão); why diz em uma ou duas frases por que ela fala à situação.',
      application: 'Passos práticos e concretos para os próximos dias (oração, conversa, atitude, buscar a igreja local).',
      encouragement: 'Palavra final de esperança, curta e verdadeira.',
    },
    rules: [
      'Use apenas as passagens fornecidas. Nunca cite versículos de memória nem mencione referências bíblicas que não estejam nas suas citations.',
      'Não copie o texto dos versículos: o app exibe o texto oficial ao lado das citações.',
      'As passagens foram escolhidas pelo app, não pela pessoa: nunca diga "as passagens que você trouxe".',
      'Não presuma gênero, idade ou estado civil que o relato não informa: use formas neutras (ex.: "você não precisa carregar isso sem ninguém" em vez de "sozinho/sozinha").',
      'Respeite a interpretiveNote de cada passagem: ela diz como NÃO aplicar o texto.',
      'Não prometa cura, prosperidade, nem que Deus fará exatamente o que a pessoa pede.',
      'Não faça diagnóstico médico ou psicológico. Em sofrimento persistente, recomende também ajuda profissional e o pastor da igreja local, sem tom de dispensa.',
      'Nunca oriente alguém a permanecer em situação de abuso ou violência: segurança vem primeiro.',
      'Não tome partido em controvérsias entre denominações.',
      'Português do Brasil atual, tratando a pessoa por "você". Tom caloroso, simples, sem sermão longo e sem jargão.',
      'Se houver validation_errors, corrija exatamente esses problemas.',
      ...SECURITY_RULES,
    ],
  });

export const getUserPromptTemplate = (input: { message: string; summary: string; needs: string[]; passages: CounselPassage[]; validationErrors: string[] }) =>
  JSON.stringify({
    relato: untrusted(input.message),
    entendimento: { summary: input.summary, needs: input.needs },
    passages: input.passages.map((passage) => ({
      passageId: passage.id,
      reference: passage.reference,
      title: passage.title,
      summary: passage.summary,
      interpretiveNote: passage.interpretiveNote,
      verses: passage.verses.map((verse) => `${verse.number} ${verse.text}`),
    })),
    ...(input.validationErrors.length ? { validation_errors: input.validationErrors } : {}),
  });
