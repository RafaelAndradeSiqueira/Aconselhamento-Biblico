import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from '../../ai/ai.module.js';
import { UsageEvent } from './entities/usage-event.entity.js';
import { UsageService } from './usage.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([UsageEvent]), AiModule],
  providers: [UsageService],
  exports: [UsageService],
})
export class UsageModule {}
