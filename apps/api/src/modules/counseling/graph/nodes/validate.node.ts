import type { Citation } from '../../../../ai/prompts/counsel.prompt.js';
import { FALLBACK_TEXT } from '../../safety/templates.js';
import { validateAnswer } from '../../validation/citation-validator.js';
import {
  formatReference,
  MAX_GENERATION_ATTEMPTS,
  type CitationView,
  type CounselingDeps,
  type CounselingResult,
  type CounselingState,
  type CounselingUpdate,
  type Draft,
  type RetrievedPassage,
} from '../counseling.state.js';

const toView = (citation: Citation, passage: RetrievedPassage): CitationView => ({
  passageId: passage.id,
  reference: formatReference(passage.bookName, passage.chapter, citation.verseStart, citation.verseEnd),
  verseStart: citation.verseStart,
  verseEnd: citation.verseEnd,
  why: citation.why,
  verses: passage.verses.filter((verse) => verse.number >= citation.verseStart && verse.number <= citation.verseEnd),
});

const textsOf = (draft: Draft) =>
  draft.mode === 'counsel' ? [draft.value.understanding, draft.value.guidance, draft.value.application, draft.value.encouragement] : [draft.value.answer];

const toResult = (draft: Draft, citations: CitationView[]): CounselingResult =>
  draft.mode === 'counsel'
    ? {
        kind: 'counsel',
        understanding: draft.value.understanding,
        guidance: draft.value.guidance,
        citations,
        application: draft.value.application,
        encouragement: draft.value.encouragement,
      }
    : { kind: 'followup', answer: draft.value.answer, citations };

export const validateNode =
  (deps: CounselingDeps) =>
  (state: CounselingState): CounselingUpdate => {
    const draft = state.draft;

    if (!draft) {
      return state.attempts >= MAX_GENERATION_ATTEMPTS ? { result: { kind: 'fallback', text: FALLBACK_TEXT } } : {};
    }

    const check = validateAnswer({ texts: textsOf(draft), citations: draft.value.citations }, state.passages, deps.aliases);
    const byId = new Map(state.passages.map((passage) => [passage.id, passage]));

    if (check.errors.length && state.attempts < MAX_GENERATION_ATTEMPTS) {
      return { validationErrors: check.errors, notes: [...state.notes, `validar: ${check.errors.length} erro(s), nova tentativa`] };
    }

    const valid = draft.value.citations.filter((_, index) => !check.invalidCitations.includes(index));

    if (check.unverifiedReferences.length || (draft.mode === 'counsel' && !valid.length)) {
      return {
        validationErrors: check.errors,
        notes: [...state.notes, `validar: resposta descartada (${check.errors.length} erro(s) após ${state.attempts} tentativas)`],
        result: { kind: 'fallback', text: FALLBACK_TEXT },
      };
    }

    return {
      validationErrors: check.errors,
      notes: check.errors.length ? [...state.notes, `validar: ${check.invalidCitations.length} citação(ões) removida(s)`] : state.notes,
      result: toResult(
        draft,
        valid.map((citation) => toView(citation, byId.get(citation.passageId)!)),
      ),
    };
  };
