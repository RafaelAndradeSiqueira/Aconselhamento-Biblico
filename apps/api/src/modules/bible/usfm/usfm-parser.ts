export interface ParsedVerse {
  number: number;
  text: string;
}

export interface ParsedChapter {
  number: number;
  title: string | null;
  verses: ParsedVerse[];
}

export interface ParsedBook {
  code: string;
  name: string;
  abbreviation: string;
  chapters: ParsedChapter[];
}

const FOOTNOTE = /\\f\s.*?\\f\*/gs;
const CROSS_REFERENCE = /\\x\s.*?\\x\*/gs;
const INLINE_QUOTE_REFERENCE = /\\rq\s.*?\\rq\*/gs;
const CHARACTER_MARKER = /\\\+?[a-z]+[0-9]*\*?/g;
const VERSE_START = /\\v\s+(\d+)\s*/g;

export function cleanUsfmText(raw: string): string {
  return raw
    .replace(FOOTNOTE, ' ')
    .replace(CROSS_REFERENCE, ' ')
    .replace(INLINE_QUOTE_REFERENCE, ' ')
    .replace(CHARACTER_MARKER, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?)\]”’])/g, '$1')
    .replace(/([(\[“‘])\s+/g, '$1')
    .trim();
}

interface VerseBuffer {
  number: number;
  raw: string;
}

export function parseUsfmBook(content: string): ParsedBook {
  let code = '';
  let name = '';
  let abbreviation = '';
  const chapters: ParsedChapter[] = [];
  let currentChapter: ParsedChapter | null = null;
  let currentVerse: VerseBuffer | null = null;

  const flushVerse = () => {
    const text = currentVerse ? cleanUsfmText(currentVerse.raw) : '';

    if (currentChapter && currentVerse && text) currentChapter.verses.push({ number: currentVerse.number, text });

    currentVerse = null;
  };

  const appendToVerse = (text: string) => {
    if (currentVerse && text.trim()) currentVerse.raw += ` ${text}`;
  };

  const readVerses = (text: string) => {
    const matches = [...text.matchAll(VERSE_START)];

    if (!matches.length) {
      appendToVerse(text);

      return;
    }

    appendToVerse(text.slice(0, matches[0]!.index));
    matches.forEach((match, i) => {
      flushVerse();
      const start = match.index! + match[0].length;
      const end = i + 1 < matches.length ? matches[i + 1]!.index : text.length;

      currentVerse = { number: Number(match[1]), raw: text.slice(start, end) };
    });
  };

  for (const line of content.replace(/^﻿/, '').split(/\r?\n/)) {
    const marker = line.match(/^\\([a-z]+[0-9]*)\s?(.*)$/);

    if (!marker) {
      appendToVerse(line);
      continue;
    }

    const [, tag, rest = ''] = marker;

    switch (tag) {
      case 'id':
        code = rest.trim().split(/\s+/)[0] ?? '';
        break;
      case 'h':
        name = rest.trim();
        break;
      case 'toc3':
        abbreviation = rest.trim();
        break;
      case 'c':
        flushVerse();
        currentChapter = { number: Number(rest.trim()), title: null, verses: [] };
        chapters.push(currentChapter);
        break;
      case 'd':
        if (currentChapter) currentChapter.title = cleanUsfmText(rest);
        break;
      case 'v':
        readVerses(line);
        break;
      case 'ide':
      case 'toc1':
      case 'toc2':
      case 'mt1':
      case 'mt':
        break;
      default:
        readVerses(rest);
    }
  }

  flushVerse();

  if (!code) throw new Error('USFM sem marcador \\id');

  return { code, name: name || code, abbreviation: abbreviation || code, chapters };
}

export function findStructuralIssues(book: ParsedBook): string[] {
  const issues: string[] = [];

  book.chapters.forEach((chapter, index) => {
    if (chapter.number !== index + 1) issues.push(`${book.code} capítulo ${chapter.number} fora de sequência (esperado ${index + 1})`);

    let previous = 0;

    for (const verse of chapter.verses) {
      if (verse.number <= previous) issues.push(`${book.code} ${chapter.number}:${verse.number} fora de ordem`);

      for (let missing = previous + 1; missing < verse.number; missing += 1) issues.push(`${book.code} ${chapter.number}:${missing} ausente`);

      previous = Math.max(previous, verse.number);
    }
  });

  return issues;
}
