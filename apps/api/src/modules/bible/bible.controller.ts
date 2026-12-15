import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { Public } from '../auth/auth.decorators.js';
import { BibleService } from './bible.service.js';
import { ChapterParamsDto } from './dto/chapter-params.dto.js';
import type { ChapterResponseDto } from './dto/chapter-response.dto.js';
import { SearchRequestDto } from './dto/search-request.dto.js';
import type { SearchResponseDto } from './dto/search-response.dto.js';
import { BibleSearchService } from './search/bible-search.service.js';

@Controller('bible')
export class BibleController {
  constructor(
    private readonly bibleService: BibleService,
    private readonly searchService: BibleSearchService,
  ) {}

  @Public()
  @Get(':book/:chapter')
  getChapter(@Param() params: ChapterParamsDto): Promise<ChapterResponseDto> {
    return this.bibleService.getChapter(params.book, params.chapter);
  }

  @Post('search')
  @HttpCode(200)
  search(@Body() body: SearchRequestDto): Promise<SearchResponseDto> {
    return this.searchService.search(body);
  }
}
