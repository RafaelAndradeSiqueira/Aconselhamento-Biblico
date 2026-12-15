import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UserRole } from '../users/entities/user.entity.js';

export const SESSION_COOKIE = 'sid';

export const IS_PUBLIC = 'auth:isPublic';
export const Public = () => SetMetadata(IS_PUBLIC, true);

export const ROLES = 'auth:roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES, roles);

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  sessionId: string;
}

export type AuthedRequest = Request & { user?: AuthUser; cookies?: Record<string, string> };

export const CurrentUser = createParamDecorator((_data: unknown, context: ExecutionContext): AuthUser => {
  const user = context.switchToHttp().getRequest<AuthedRequest>().user;

  if (!user) throw new Error('CurrentUser usado em rota pública');

  return user;
});
