export interface BookAliasSource {
  code: string;
  name: string;
  abbreviation: string;
}

export interface FoundReference {
  text: string;
  books: string[];
  chapter: number;
  verse: number | null;
}

interface Alias {
  books: Set<string>;
  fullName: boolean;
}

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const EXTRA_FULL_NAMES: Record<string, string> = { salmo: 'PSA', cantico: 'SNG', 'canticos dos canticos': 'SNG' };
const EXTRA_ABBREVIATIONS: Record<string, string> = { jo: 'JHN', '1jo': '1JN', '2jo': '2JN', '3jo': '3JN', pv: 'PRO', jl: 'JOL', jó: 'JOB' };

export interface AliasIndex {
  exact: Map<string, Alias>;
  folded: Map<string, Alias>;
}

const exactKey = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim();
const foldedKey = (text: string) => normalize(text).replace(/\s+/g, ' ').trim();

export function buildAliasIndex(books: BookAliasSource[]): AliasIndex {
  const index: AliasIndex = { exact: new Map(), folded: new Map() };

  const put = (map: Map<string, Alias>, key: string, code: string, fullName: boolean) => {
    const current = map.get(key) ?? { books: new Set<string>(), fullName };

    current.books.add(code);
    current.fullName = current.fullName || fullName;
    map.set(key, current);
  };

  const add = (alias: string, code: string, fullName: boolean) => {
    put(index.exact, exactKey(alias), code, fullName);
    put(index.folded, foldedKey(alias), code, fullName);
  };

  for (const book of books) {
    add(book.name, book.code, true);
    add(book.name.replace(/^([123]) /, '$1'), book.code, true);
    add(book.abbreviation, book.code, false);
    add(book.abbreviation.replace(/^([123])(\S)/, '$1 $2'), book.code, false);
  }

  for (const [alias, code] of Object.entries(EXTRA_FULL_NAMES)) add(alias, code, true);

  for (const [alias, code] of Object.entries(EXTRA_ABBREVIATIONS)) {
    add(alias, code, false);
    add(alias.replace(/^([123])/, '$1 '), code, false);
  }

  return index;
}

const REFERENCE_PATTERN = /(?<![\p{L}\d])((?:[123]\s?)?\p{L}+(?:\s(?:dos|de)\s\p{L}+)?)\s+(\d{1,3})(?:\s*[:.,]\s*(\d{1,3})(?:\s*[-–]\s*\d{1,3})?)?(?!\d)/gu;

export function findBibleReferences(text: string, aliases: AliasIndex): FoundReference[] {
  const found: FoundReference[] = [];

  const pattern = new RegExp(REFERENCE_PATTERN.source, REFERENCE_PATTERN.flags);
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text))) {
    const alias = aliases.exact.get(exactKey(match[1]!)) ?? aliases.folded.get(foldedKey(match[1]!));
    const verse = match[3] ? Number(match[3]) : null;

    if (!alias || (!alias.fullName && verse === null)) {
      pattern.lastIndex = match.index + 1;
      continue;
    }

    found.push({ text: match[0], books: [...alias.books], chapter: Number(match[2]), verse });
  }

  return found;
}
