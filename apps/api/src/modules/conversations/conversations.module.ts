import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiModule } from '../../ai/ai.module.js';
import { CounselingModule } from '../counseling/counseling.module.js';
import { UsageModule } from '../usage/usage.module.js';
import { User } from '../users/entities/user.entity.js';
import { ConversationRunner } from './conversation-runner.js';
import { ConversationsController } from './conversations.controller.js';
import { ConversationsService } from './conversations.service.js';
import { Conversation } from './entities/conversation.entity.js';
import { Message } from './entities/message.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Conversation, Message, User]), AiModule, CounselingModule, UsageModule],
  controllers: [ConversationsController],
  providers: [ConversationsService, ConversationRunner],
  exports: [ConversationRunner],
})
export class ConversationsModule {}
