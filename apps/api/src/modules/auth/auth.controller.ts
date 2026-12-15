import { Body, Controller, HttpCode, Post, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { parseEnv } from '../../config/env.js';
import { CurrentUser, Public, SESSION_COOKIE, type AuthUser } from './auth.decorators.js';
import { AuthService, toMe } from './auth.service.js';
import { EmailDto, LoginDto, RegisterDto, ResetPasswordDto, TokenDto, type MeResponseDto, type MessageResponseDto } from './dto/auth.dto.js';
import { SessionsService } from './sessions.service.js';

const NEUTRAL_REGISTER = 'Se o e-mail estiver correto, você vai receber um link para confirmar a conta. Confira também a caixa de spam.';
const NEUTRAL_EMAIL = 'Se houver uma conta com este e-mail, enviamos o link. Confira também a caixa de spam.';

export const sessionCookieOptions = () => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: parseEnv().COOKIE_SECURE,
  path: new URL(parseEnv().APP_URL).pathname,
});

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionsService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('register')
  @HttpCode(202)
  async register(@Body() dto: RegisterDto): Promise<MessageResponseDto> {
    await this.auth.register(dto);

    return { message: NEUTRAL_REGISTER };
  }

  @Public()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @Post('verify-email')
  @HttpCode(200)
  async verifyEmail(@Body() dto: TokenDto): Promise<MessageResponseDto> {
    await this.auth.verifyEmail(dto.token);

    return { message: 'E-mail confirmado! Agora você já pode entrar.' };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('resend-verification')
  @HttpCode(202)
  async resendVerification(@Body() dto: EmailDto): Promise<MessageResponseDto> {
    await this.auth.resendVerification(dto.email);

    return { message: NEUTRAL_EMAIL };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) response: Response): Promise<MeResponseDto> {
    const { token, user } = await this.auth.login(dto.email, dto.password);

    response.cookie(SESSION_COOKIE, token, { ...sessionCookieOptions(), maxAge: this.sessions.maxAgeMs });

    return toMe(user);
  }

  @Post('logout')
  @HttpCode(200)
  async logout(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) response: Response): Promise<MessageResponseDto> {
    await this.sessions.revoke(user.sessionId);
    response.clearCookie(SESSION_COOKIE, sessionCookieOptions());

    return { message: 'Até logo!' };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('forgot-password')
  @HttpCode(202)
  async forgotPassword(@Body() dto: EmailDto): Promise<MessageResponseDto> {
    await this.auth.forgotPassword(dto.email);

    return { message: NEUTRAL_EMAIL };
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<MessageResponseDto> {
    await this.auth.resetPassword(dto.token, dto.password);

    return { message: 'Senha alterada. Entre com a nova senha.' };
  }
}
