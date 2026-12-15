import { FALLBACK_TEXT } from '../../safety/templates.js';
import type { CounselingDeps, CounselingState, CounselingUpdate, RetrievedPassage } from '../counseling.state.js';

export const retrieveNode =
  (deps: CounselingDeps) =>
  async (state: CounselingState): Promise<CounselingUpdate> => {
    const understanding = state.understanding!;
    const { results } = await deps.search({ query: understanding.searchQuery, themes: understanding.themes });

    if (!results.length) return { notes: [...state.notes, 'recuperar: nenhuma passagem'], result: { kind: 'fallback', text: FALLBACK_TEXT } };

    const verses = await deps.verses(results);
    const passages: RetrievedPassage[] = results.map((result, index) => ({
      id: result.id,
      reference: result.reference,
      bookName: deps.bookName(result.book),
      book: result.book,
      chapter: result.chapter,
      verseStart: result.verseStart,
      verseEnd: result.verseEnd,
      title: result.title,
      summary: result.summary,
      interpretiveNote: result.interpretiveNote,
      verses: verses[index] ?? [],
    }));

    return { passages };
  };
