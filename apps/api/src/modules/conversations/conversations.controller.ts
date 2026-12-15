import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser, type AuthUser } from '../auth/auth.decorators.js';
import { ConversationsService } from './conversations.service.js';
import { FollowupDto, StartConversationDto, type ConversationDetailDto, type ConversationListDto } from './dto/conversation.dto.js';

@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<ConversationListDto> {
    return this.conversations.list(user.id);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post()
  start(@CurrentUser() user: AuthUser, @Body() dto: StartConversationDto): Promise<ConversationDetailDto> {
    return this.conversations.start(user.id, dto.message);
  }

  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string): Promise<ConversationDetailDto> {
    return this.conversations.get(user.id, id);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':id/messages')
  followup(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string, @Body() dto: FollowupDto): Promise<ConversationDetailDto> {
    return this.conversations.followup(user.id, id, dto.message);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':id/retry')
  @HttpCode(200)
  retry(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string): Promise<ConversationDetailDto> {
    return this.conversations.retry(user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser, @Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    await this.conversations.remove(user.id, id);
  }
}
