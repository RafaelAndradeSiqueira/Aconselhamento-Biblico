export class VerseResponseDto {
  number: number;
  text: string;
}

export class ChapterResponseDto {
  translation: string;
  book: string;
  bookName: string;
  chapter: number;
  title: string | null;
  verses: VerseResponseDto[];
  attribution: string;
}
