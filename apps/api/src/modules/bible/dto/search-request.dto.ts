import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { THEME_SLUGS, type ThemeSlug } from '../themes.js';

export class SearchRequestDto {
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  query: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsIn(THEME_SLUGS, { each: true })
  themes?: ThemeSlug[];

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;
}
