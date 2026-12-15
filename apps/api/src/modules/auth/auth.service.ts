import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, type Repository } from 'typeorm';
import { parseEnv } from '../../config/env.js';
import { hashPassword, verifyPassword } from '../../common/security/passwords.js';
import { generateToken, hashToken } from '../../common/security/tokens.js';
import { MailService } from '../mail/mail.service.js';
import { accountDeletedMail, accountExistsMail, resetPasswordMail, verifyEmailMail } from '../mail/mail.templates.js';
import type { User } from '../users/entities/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { MeResponseDto, RegisterDto } from './dto/auth.dto.js';
import { UserToken, type UserTokenPurpose } from './entities/user-token.entity.js';
import { SessionsService } from './sessions.service.js';

const TOKEN_TTL_MS: Record<UserTokenPurpose, number> = { verify_email: 24 * 60 * 60_000, reset_password: 60 * 60_000 };
const INVALID_LINK = 'Este link é inválido ou expirou. Peça um novo.';

export const EMAIL_NOT_VERIFIED = 'EMAIL_NOT_VERIFIED';

export const toMe = (user: Pick<User, 'id' | 'name' | 'email' | 'role' | 'createdAt'>): MeResponseDto => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt.toISOString(),
});

@Injectable()
export class AuthService {
  private readonly env = parseEnv();

  constructor(
    private readonly users: UsersService,
    private readonly sessions: SessionsService,
    private readonly mail: MailService,
    @InjectRepository(UserToken) private readonly tokens: Repository<UserToken>,
  ) {}

  private link(path: string, token?: string) {
    return `${this.env.APP_URL}${path}${token ? `?token=${encodeURIComponent(token)}` : ''}`;
  }

  private async issueToken(userId: string, purpose: UserTokenPurpose) {
    const token = generateToken();

    await this.revokeTokens(userId, purpose);
    await this.tokens.insert({ userId, purpose, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + TOKEN_TTL_MS[purpose]) });

    return token;
  }

  private async revokeTokens(userId: string, purpose: UserTokenPurpose) {
    await this.tokens.update({ userId, purpose, usedAt: IsNull() }, { usedAt: new Date() });
  }

  private async consumeToken(token: string, purpose: UserTokenPurpose): Promise<{ userId: string }> {
    const [rows] = (await this.tokens.query(
      `UPDATE user_tokens SET used_at = now() WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now() RETURNING user_id AS "userId"`,
      [hashToken(token), purpose],
    )) as [Array<{ userId: string }>, number];
    const record = rows[0];

    if (!record) throw new BadRequestException(INVALID_LINK);

    return record;
  }

  async register(dto: RegisterDto): Promise<void> {
    const existing = await this.users.findByEmail(dto.email);

    if (existing) {
      await this.mail.send(accountExistsMail(existing.email, existing.name, this.link('/entrar'), this.link('/esqueci-a-senha')));

      return;
    }

    const user = await this.users.create({
      name: dto.name,
      email: dto.email,
      passwordHash: await hashPassword(dto.password),
      termsVersion: this.env.TERMS_VERSION,
    });
    const token = await this.issueToken(user.id, 'verify_email');

    await this.mail.send(verifyEmailMail(user.email, this.link('/confirmar-email', token)));
  }

  async verifyEmail(token: string): Promise<void> {
    const record = await this.consumeToken(token, 'verify_email');

    await this.users.update(record.userId, { emailVerifiedAt: new Date() });
  }

  async resendVerification(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);

    if (!user || user.emailVerifiedAt || user.disabledAt) return;
    const token = await this.issueToken(user.id, 'verify_email');

    await this.mail.send(verifyEmailMail(user.email, this.link('/confirmar-email', token)));
  }

  async login(email: string, password: string): Promise<{ token: string; user: User }> {
    const user = await this.users.findByEmail(email);
    const valid = await verifyPassword(password, user?.passwordHash);

    if (!user || !valid) throw new UnauthorizedException('E-mail ou senha incorretos.');
    if (user.disabledAt) throw new ForbiddenException('Esta conta foi desativada.');
    if (!user.emailVerifiedAt)
      throw new ForbiddenException({ message: 'Confirme seu e-mail antes de entrar. Enviamos o link no cadastro.', code: EMAIL_NOT_VERIFIED });

    await this.users.update(user.id, { lastLoginAt: new Date() });

    return { token: await this.sessions.create(user.id), user };
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);

    if (!user || user.disabledAt) return;
    const token = await this.issueToken(user.id, 'reset_password');

    await this.mail.send(resetPasswordMail(user.email, user.name, this.link('/redefinir-senha', token)));
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const record = await this.consumeToken(token, 'reset_password');

    if ((await this.users.findById(record.userId))?.disabledAt) throw new BadRequestException(INVALID_LINK);
    await this.users.update(record.userId, { passwordHash: await hashPassword(password), emailVerifiedAt: new Date() });
    await this.sessions.revokeAll(record.userId);
  }

  async changePassword(userId: string, sessionId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.users.findById(userId);

    if (!user || !(await verifyPassword(currentPassword, user.passwordHash))) throw new BadRequestException('A senha atual está incorreta.');
    await this.users.update(userId, { passwordHash: await hashPassword(newPassword) });
    await this.revokeTokens(userId, 'reset_password');
    await this.sessions.revokeAll(userId, sessionId);
  }

  async updateName(userId: string, name: string): Promise<MeResponseDto> {
    await this.users.update(userId, { name });

    return toMe((await this.users.findById(userId))!);
  }

  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.users.findById(userId);

    if (!user || !(await verifyPassword(password, user.passwordHash))) throw new BadRequestException('Senha incorreta.');
    await this.users.delete(userId);
    await this.mail.send(accountDeletedMail(user.email, user.name));
  }
}
