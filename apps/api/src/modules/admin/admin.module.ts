import { Module } from '@nestjs/common';
import { AiModule } from '../../ai/ai.module.js';
import { AuthModule } from '../auth/auth.module.js';
import { CounselingModule } from '../counseling/counseling.module.js';
import { UsageModule } from '../usage/usage.module.js';
import { UsersModule } from '../users/users.module.js';
import { AdminController } from './admin.controller.js';
import { AdminService } from './admin.service.js';

@Module({
  imports: [AiModule, AuthModule, UsersModule, UsageModule, CounselingModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
