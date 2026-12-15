import type { HistoryTurn } from '../../ai/prompts/followup.prompt.js';
import { THEMES, type ThemeSlug } from '../bible/themes.js';
import type { CounselingResult } from '../counseling/graph/counseling.state.js';

const MAX_TURN_CHARS = 2500;

const clip = (text: string) => (text.length > MAX_TURN_CHARS ? `${text.slice(0, MAX_TURN_CHARS)}…` : text);

export function resultToHistoryText(result: CounselingResult): string {
  switch (result.kind) {
    case 'counsel':
      return clip(
        [
          result.understanding,
          result.guidance,
          `Passagens citadas: ${result.citations.map((citation) => citation.reference).join('; ')}.`,
          result.application,
          result.encouragement,
        ].join('\n\n'),
      );
    case 'followup':
      return clip(
        [result.answer, result.citations.length ? `Passagens citadas: ${result.citations.map((citation) => citation.reference).join('; ')}.` : '']
          .join('\n\n')
          .trim(),
      );
    case 'crisis':
      return '(Resposta de segurança com contatos de ajuda imediata: CVV 188, SAMU 192, Polícia 190.)';
    default:
      return result.text;
  }
}

export interface StoredTurn {
  role: 'user' | 'assistant';
  content: string | null;
  result: CounselingResult | null;
}

export function buildHistory(turns: StoredTurn[]): HistoryTurn[] {
  const hasCounsel = turns.some((turn) => turn.result?.kind === 'counsel');

  if (!hasCounsel) return [];

  const history: HistoryTurn[] = [];

  turns.forEach((turn, index) => {
    if (turn.role === 'user') {
      const answer = turns[index + 1];

      if (answer?.result && turn.content)
        history.push({ role: 'user', content: clip(turn.content) }, { role: 'assistant', content: resultToHistoryText(answer.result) });
    }
  });

  return history;
}

export function titleFromThemes(themes: ThemeSlug[]): string | null {
  const labels = themes.map((slug) => THEMES[slug]).filter(Boolean);

  return labels.length ? labels.slice(0, 2).join(' · ') : null;
}
