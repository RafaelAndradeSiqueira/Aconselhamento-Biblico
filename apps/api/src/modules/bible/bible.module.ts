import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from '../../ai/ai.module.js';
import { BibleController } from './bible.controller.js';
import { BibleService } from './bible.service.js';
import { BIBLE_ENTITIES } from './entities/index.js';
import { BibleSearchService } from './search/bible-search.service.js';

@Module({
  imports: [TypeOrmModule.forFeature(BIBLE_ENTITIES), AiModule],
  controllers: [BibleController],
  providers: [BibleService, BibleSearchService],
  exports: [BibleService, BibleSearchService],
})
export class BibleModule {}
