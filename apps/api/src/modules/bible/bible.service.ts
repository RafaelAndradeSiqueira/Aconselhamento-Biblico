import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, type Repository } from 'typeorm';
import { DEFAULT_TRANSLATION_CODE } from './bible.constants.js';
import type { ChapterResponseDto } from './dto/chapter-response.dto.js';
import { BibleBook, BibleChapter, BibleTranslation, BibleVerse } from './entities/index.js';

@Injectable()
export class BibleService {
  constructor(
    @InjectRepository(BibleTranslation) private readonly translations: Repository<BibleTranslation>,
    @InjectRepository(BibleBook) private readonly books: Repository<BibleBook>,
    @InjectRepository(BibleChapter) private readonly chapters: Repository<BibleChapter>,
    @InjectRepository(BibleVerse) private readonly verses: Repository<BibleVerse>,
  ) {}

  async getChapter(bookCode: string, chapterNumber: number, translationCode = DEFAULT_TRANSLATION_CODE): Promise<ChapterResponseDto> {
    const [translation, book, chapter] = await Promise.all([
      this.translations.findOneBy({ code: translationCode }),
      this.books.findOneBy({ code: bookCode }),
      this.chapters.findOneBy({ translationCode, bookCode, chapter: chapterNumber }),
    ]);

    if (!translation || !book || !chapter) throw new NotFoundException(`Capítulo ${bookCode} ${chapterNumber} não encontrado`);

    const verses = await this.verses.find({
      where: { translationCode, bookCode, chapter: chapterNumber },
      order: { verse: 'ASC' },
    });

    return {
      translation: translation.code,
      book: book.code,
      bookName: book.name,
      chapter: chapter.chapter,
      title: chapter.title,
      verses: verses.map(({ verse, text }) => ({ number: verse, text })),
      attribution: translation.attribution,
    };
  }

  async getVerseRanges(
    ranges: ReadonlyArray<{ book: string; chapter: number; verseStart: number; verseEnd: number }>,
    translationCode = DEFAULT_TRANSLATION_CODE,
  ): Promise<Array<Array<{ number: number; text: string }>>> {
    return Promise.all(
      ranges.map(async (range) => {
        const verses = await this.verses.find({
          where: { translationCode, bookCode: range.book, chapter: range.chapter, verse: Between(range.verseStart, range.verseEnd) },
          order: { verse: 'ASC' },
        });

        return verses.map(({ verse, text }) => ({ number: verse, text }));
      }),
    );
  }

  async getAttribution(translationCode = DEFAULT_TRANSLATION_CODE): Promise<string> {
    const translation = await this.translations.findOneBy({ code: translationCode });

    if (!translation) throw new NotFoundException(`Tradução ${translationCode} não encontrada`);

    return translation.attribution;
  }

  listBooks(): Promise<BibleBook[]> {
    return this.books.find({ order: { position: 'ASC' } });
  }
}
