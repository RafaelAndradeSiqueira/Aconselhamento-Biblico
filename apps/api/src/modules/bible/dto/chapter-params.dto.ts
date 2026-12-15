import { Type } from 'class-transformer';
import { IsInt, Matches, Max, Min } from 'class-validator';

export class ChapterParamsDto {
  @Matches(/^[1-3A-Z]{3}$/, { message: 'book deve ser um código USFM de 3 caracteres (ex.: PHP)' })
  book: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(150)
  chapter: number;
}
