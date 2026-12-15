import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, type Repository } from 'typeorm';
import { parseEnv } from '../../config/env.js';
import { generateToken, hashToken } from '../../common/security/tokens.js';
import { Session } from './entities/session.entity.js';

const TOUCH_INTERVAL_MS = 5 * 60_000;

@Injectable()
export class SessionsService {
  private readonly ttlMs = parseEnv().SESSION_TTL_DAYS * 24 * 60 * 60_000;

  constructor(@InjectRepository(Session) private readonly sessions: Repository<Session>) {}

  get maxAgeMs() {
    return this.ttlMs;
  }

  async create(userId: string): Promise<string> {
    const token = generateToken();

    await this.sessions.insert({ userId, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + this.ttlMs) });

    return token;
  }

  async resolve(token: string): Promise<Session | null> {
    const session = await this.sessions.findOne({ where: { tokenHash: hashToken(token) }, relations: { user: true } });

    if (!session || session.expiresAt.getTime() <= Date.now() || session.user.disabledAt) return null;

    if (Date.now() - session.lastSeenAt.getTime() > TOUCH_INTERVAL_MS) {
      await this.sessions.update(session.id, { lastSeenAt: new Date() });
    }

    return session;
  }

  async revoke(sessionId: string) {
    await this.sessions.delete(sessionId);
  }

  async revokeAll(userId: string, exceptSessionId?: string) {
    await this.sessions.delete(exceptSessionId ? { userId, id: Not(exceptSessionId) } : { userId });
  }
}
