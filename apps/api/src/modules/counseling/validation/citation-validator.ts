import type { Citation } from '../../../ai/prompts/counsel.prompt.js';
import { findBibleReferences, type AliasIndex } from './bible-references.js';

export interface PassageRange {
  id: string;
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number;
}

export interface AnswerToValidate {
  texts: string[];
  citations: Citation[];
}

export interface CitationValidation {
  errors: string[];
  invalidCitations: number[];
  unverifiedReferences: string[];
}

export function validateAnswer(answer: AnswerToValidate, candidates: PassageRange[], aliases: AliasIndex): CitationValidation {
  const byId = new Map(candidates.map((candidate) => [candidate.id, candidate]));
  const errors: string[] = [];
  const invalidCitations: number[] = [];
  const seen = new Set<string>();

  answer.citations.forEach((citation, index) => {
    const passage = byId.get(citation.passageId);

    const fail = (reason: string) => {
      errors.push(`citations[${index}] (${citation.passageId}): ${reason}`);
      invalidCitations.push(index);
    };

    if (!passage) return fail('passageId não está entre as passagens fornecidas');
    if (seen.has(citation.passageId)) return fail('passagem citada mais de uma vez');
    if (citation.verseStart > citation.verseEnd) return fail('verseStart maior que verseEnd');

    if (citation.verseStart < passage.verseStart || citation.verseEnd > passage.verseEnd) {
      return fail(`faixa ${citation.verseStart}-${citation.verseEnd} fora da passagem (${passage.verseStart}-${passage.verseEnd})`);
    }

    seen.add(citation.passageId);
  });

  const cited = answer.citations.filter((_, index) => !invalidCitations.includes(index)).map((citation) => byId.get(citation.passageId)!);
  const freeText = [...answer.texts, ...answer.citations.map((citation) => citation.why)].join('\n');
  const unverifiedReferences = findBibleReferences(freeText, aliases)
    .filter(
      (reference) =>
        !cited.some(
          (passage) =>
            reference.books.includes(passage.book) &&
            reference.chapter === passage.chapter &&
            (reference.verse === null || (reference.verse >= passage.verseStart && reference.verse <= passage.verseEnd)),
        ),
    )
    .map((reference) => reference.text);

  for (const reference of unverifiedReferences)
    errors.push(`referência "${reference}" no texto não corresponde a nenhuma citação válida: remova-a ou cite a passagem`);

  return { errors, invalidCitations, unverifiedReferences };
}
