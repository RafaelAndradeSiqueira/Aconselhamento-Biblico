import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { parseEnv } from './config/env.js';
import { Public } from './modules/auth/auth.decorators.js';

@Controller()
export class HealthController {
  @Public()
  @SkipThrottle()
  @Get('health')
  health() {
    return { status: 'ok' };
  }

  @Public()
  @Get('public/config')
  config() {
    const env = parseEnv();

    return {
      termsVersion: env.TERMS_VERSION,
      dailyConversationLimit: env.DAILY_CONVERSATION_LIMIT,
      maxMessagesPerConversation: 3,
      contactEmail: env.CONTACT_EMAIL,
    };
  }
}
