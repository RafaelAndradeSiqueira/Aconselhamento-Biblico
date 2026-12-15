import { z } from 'zod';
import { THEME_SLUGS, THEMES } from '../../modules/bible/themes.js';
import type { HistoryTurn } from './followup.prompt.js';
import { SECURITY_RULES, untrusted } from './shared.js';

export const UNDERSTANDING_PROMPT_VERSION = 'understanding-v2';

export const understandingSchema = z.object({
  summary: z.string().min(20).max(500),
  needs: z.array(z.string().min(3).max(120)).min(1).max(3),
  themes: z.array(z.enum(THEME_SLUGS)).min(1).max(3),
  searchQuery: z.string().min(20).max(300),
});

export type Understanding = z.infer<typeof understandingSchema>;

export const getSystemPrompt = () =>
  JSON.stringify({
    role: 'Conselheiro cristão de tradição batista que escuta antes de responder',
    task: 'Entender o relato e preparar a busca de passagens bíblicas.',
    rules: [
      'summary: 1 a 2 frases, em terceira pessoa, com a situação e o que a pessoa sente.',
      'needs: de 1 a 3 necessidades espirituais ou práticas (ex.: "consolo no luto", "coragem para decidir").',
      'themes: de 1 a 3 temas do catálogo, os mais centrais.',
      'searchQuery: a NECESSIDADE espiritual em linguagem simples, não a descrição da dor. Ex.: para "meu pai morreu e sinto um vazio" escreva "consolo de Deus no luto pela morte de alguém querido; esperança da ressurreição; Deus perto dos que choram". Não inclua nomes, lugares nem dados pessoais.',
      'Se houver conversa_anterior, o relato é a NOVA mensagem: entenda-a no contexto da conversa e faça a searchQuery sobre o que ela pede agora.',
      ...SECURITY_RULES,
    ],
    themes: THEMES,
  });

export const getUserPromptTemplate = (message: string, history: HistoryTurn[] = []) =>
  JSON.stringify({
    ...(history.length
      ? { conversa_anterior: history.map((turn) => ({ autor: turn.role === 'user' ? 'pessoa' : 'conselheiro', texto: untrusted(turn.content) })) }
      : {}),
    relato: untrusted(message),
  });
