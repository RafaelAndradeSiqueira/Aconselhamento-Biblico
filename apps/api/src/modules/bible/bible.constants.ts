export const DEFAULT_TRANSLATION_CODE = 'BLIVRE2018';

export const EMBEDDING_DIMENSIONS = 1536;

export function passageId(bookCode: string, chapter: number, verseStart: number, verseEnd: number): string {
  return `${bookCode}.${chapter}.${verseStart}-${verseEnd}`;
}
