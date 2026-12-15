import { describe, expect, it } from 'vitest';
import { cleanUsfmText, findStructuralIssues, parseUsfmBook } from '../src/modules/bible/usfm/usfm-parser.js';

const SAMPLE = [
  '﻿\\id PHP - BÍBLIA LIVRE TEXTUS RECEPTUS ',
  '\\ide UTF-8',
  '\\h Filipenses ',
  '\\toc3 Fp ',
  '\\mt1 Carta de Paulo aos Filipenses  ',
  '\\c 1',
  '\\p',
  '\\v 1  Paulo e Timóteo, servos de Jesus Cristo , \\f + \\fr 1:1 \\ft N4:Cristo Jesus \\f* a todos os santos.  ',
  '\\v 2  Haja convosco a graça \\add e \\add* paz.  ',
  '\\c 2',
  '\\d Salmo de Davi.',
  '\\v 1  “Eis que a virgem conceberá”. \\rq Isaías 7:14 \\rq*  ',
  'continuação sem marcador.',
  '\\v 2  Último.',
].join('\r\n');

describe('cleanUsfmText', () => {
  it('remove notas de rodapé e ajusta o espaço antes da pontuação', () => {
    expect(cleanUsfmText('Jesus Cristo , \\f + \\fr 1:1 \\ft N4:Cristo Jesus \\f* a todos')).toBe('Jesus Cristo, a todos');
  });

  it('remove referências cruzadas \\rq e mantém o texto de \\add', () => {
    expect(cleanUsfmText('conceberá”. \\rq Isaías 7:14 \\rq*')).toBe('conceberá”.');
    expect(cleanUsfmText('A salvação \\add vem \\add* do SENHOR')).toBe('A salvação vem do SENHOR');
  });
});

describe('parseUsfmBook', () => {
  const book = parseUsfmBook(SAMPLE);

  it('lê os metadados do livro', () => {
    expect(book).toMatchObject({ code: 'PHP', name: 'Filipenses', abbreviation: 'Fp' });
  });

  it('separa capítulos e versículos limpos', () => {
    expect(book.chapters).toHaveLength(2);
    expect(book.chapters[0]!.verses).toEqual([
      { number: 1, text: 'Paulo e Timóteo, servos de Jesus Cristo, a todos os santos.' },
      { number: 2, text: 'Haja convosco a graça e paz.' },
    ]);
  });

  it('guarda o título \\d do capítulo e junta linhas de continuação ao versículo', () => {
    expect(book.chapters[1]!.title).toBe('Salmo de Davi.');
    expect(book.chapters[1]!.verses[0]!.text).toBe('“Eis que a virgem conceberá”. continuação sem marcador.');
  });

  it('não aponta problemas numa estrutura sequencial', () => {
    expect(findStructuralIssues(book)).toEqual([]);
  });

  it('aponta versículo ausente uma única vez, sem cascata', () => {
    const broken = parseUsfmBook('\\id GEN\n\\c 1\n\\v 1 a\n\\v 3 c\n\\v 4 d');

    expect(findStructuralIssues(broken)).toEqual(['GEN 1:2 ausente']);
  });

  it('descarta versículo que só tem nota de rodapé', () => {
    const onlyNote = parseUsfmBook('\\id ACT\n\\c 28\n\\v 28 a\n\\v 29  \\f + \\fr 28:29 \\ft N4 não contém \\f*\n\\v 30 c');

    expect(onlyNote.chapters[0]!.verses.map((verse) => verse.number)).toEqual([28, 30]);
  });
});
