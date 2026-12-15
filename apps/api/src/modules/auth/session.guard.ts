import { ForbiddenException, Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '../users/entities/user.entity.js';
import { IS_PUBLIC, ROLES, SESSION_COOKIE, type AuthedRequest } from './auth.decorators.js';
import { SessionsService } from './sessions.service.js';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()])) return true;

    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token = request.cookies?.[SESSION_COOKIE];
    const session = token ? await this.sessions.resolve(token) : null;

    if (!session) throw new UnauthorizedException('Sua sessão expirou. Entre novamente.');

    const { user } = session;

    request.user = { id: user.id, name: user.name, email: user.email, role: user.role, sessionId: session.id };

    const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES, [context.getHandler(), context.getClass()]);

    if (roles && !roles.includes(user.role)) throw new ForbiddenException('Acesso restrito.');

    return true;
  }
}
