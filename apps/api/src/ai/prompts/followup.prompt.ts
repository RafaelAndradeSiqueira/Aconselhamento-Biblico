import { z } from 'zod';
import { citationSchema, type CounselPassage } from './counsel.prompt.js';
import { SECURITY_RULES, untrusted } from './shared.js';

export const FOLLOWUP_PROMPT_VERSION = 'followup-v1';

export const followupSchema = z.object({
  answer: z.string().min(60).max(2000),
  citations: z.array(citationSchema).max(3),
});

export type FollowupAnswer = z.infer<typeof followupSchema>;

export interface HistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export const getSystemPrompt = () =>
  JSON.stringify({
    role: 'Conselheiro cristão de tradição batista, coerente com a Declaração Doutrinária da Convenção Batista Brasileira',
    task: 'Responder à pergunta de acompanhamento da pessoa, continuando o aconselhamento já dado na conversa.',
    output_parts: {
      answer: 'Resposta direta, acolhedora e curta (2 a 4 parágrafos), sem repetir o aconselhamento anterior.',
      citations:
        'De 0 a 3 passagens, SOMENTE entre as fornecidas, com a menor faixa de versículos que sustenta o ponto. Pode ficar vazio se a pergunta não pedir novo texto bíblico.',
    },
    rules: [
      'Use apenas as passagens fornecidas. Nunca cite versículos de memória nem mencione referências bíblicas que não estejam nas suas citations.',
      'Não copie o texto dos versículos: o app exibe o texto oficial ao lado das citações.',
      'As passagens foram escolhidas pelo app, não pela pessoa.',
      'Não presuma gênero, idade ou estado civil que a conversa não informa.',
      'Não prometa cura, prosperidade, nem que Deus fará exatamente o que a pessoa pede.',
      'Não faça diagnóstico médico ou psicológico; em sofrimento persistente, recomende também ajuda profissional e o pastor da igreja local.',
      'Nunca oriente alguém a permanecer em situação de abuso ou violência.',
      'Português do Brasil atual, tratando a pessoa por "você".',
      'Se houver validation_errors, corrija exatamente esses problemas.',
      ...SECURITY_RULES,
    ],
  });

export const getUserPromptTemplate = (input: { history: HistoryTurn[]; message: string; passages: CounselPassage[]; validationErrors: string[] }) =>
  JSON.stringify({
    conversa_anterior: input.history.map((turn) => ({ autor: turn.role === 'user' ? 'pessoa' : 'conselheiro', texto: untrusted(turn.content) })),
    nova_mensagem: untrusted(input.message),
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
