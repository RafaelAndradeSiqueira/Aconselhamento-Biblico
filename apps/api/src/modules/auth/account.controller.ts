import { Body, Controller, Delete, Get, HttpCode, Patch, Post, Res } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { UsersService } from '../users/users.service.js';
import { sessionCookieOptions } from './auth.controller.js';
import { CurrentUser, SESSION_COOKIE, type AuthUser } from './auth.decorators.js';
import { AuthService, toMe } from './auth.service.js';
import { ChangePasswordDto, DeleteAccountDto, UpdateProfileDto, type MeResponseDto, type MessageResponseDto } from './dto/auth.dto.js';

@Controller('me')
export class AccountController {
  constructor(
    private readonly auth: AuthService,
    private readonly users: UsersService,
  ) {}

  @Get()
  async me(@CurrentUser() current: AuthUser): Promise<MeResponseDto> {
    return toMe((await this.users.findById(current.id))!);
  }

  @Patch()
  updateProfile(@CurrentUser() current: AuthUser, @Body() dto: UpdateProfileDto): Promise<MeResponseDto> {
    return this.auth.updateName(current.id, dto.name);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('password')
  @HttpCode(200)
  async changePassword(@CurrentUser() current: AuthUser, @Body() dto: ChangePasswordDto): Promise<MessageResponseDto> {
    await this.auth.changePassword(current.id, current.sessionId, dto.currentPassword, dto.newPassword);

    return { message: 'Senha alterada. As outras sessões foram encerradas.' };
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Delete()
  @HttpCode(200)
  async deleteAccount(
    @CurrentUser() current: AuthUser,
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MessageResponseDto> {
    await this.auth.deleteAccount(current.id, dto.password);
    response.clearCookie(SESSION_COOKIE, sessionCookieOptions());

    return { message: 'Sua conta e todas as suas conversas foram excluídas.' };
  }
}
