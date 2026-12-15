import { BibleBook } from './bible-book.entity.js';
import { BibleChapter } from './bible-chapter.entity.js';
import { BiblePassage } from './bible-passage.entity.js';
import { BibleTranslation } from './bible-translation.entity.js';
import { BibleVerse } from './bible-verse.entity.js';

export { BibleBook, BibleChapter, BiblePassage, BibleTranslation, BibleVerse };

export const BIBLE_ENTITIES = [BibleTranslation, BibleBook, BibleChapter, BibleVerse, BiblePassage];
