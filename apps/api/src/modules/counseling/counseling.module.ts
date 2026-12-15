import { Module } from '@nestjs/common';
import { AiModule } from '../../ai/ai.module.js';
import { BibleModule } from '../bible/bible.module.js';
import { CounselingService } from './counseling.service.js';

@Module({
  imports: [AiModule, BibleModule],
  providers: [CounselingService],
  exports: [CounselingService],
})
export class CounselingModule {}
