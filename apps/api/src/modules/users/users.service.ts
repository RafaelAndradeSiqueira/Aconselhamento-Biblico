import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { User } from './entities/user.entity.js';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  get repository() {
    return this.users;
  }

  findById(id: string) {
    return this.users.findOneBy({ id });
  }

  findByEmail(email: string) {
    return this.users.findOneBy({ email: normalizeEmail(email) });
  }

  async create(input: { name: string; email: string; passwordHash: string; termsVersion: string }) {
    return this.users.save(this.users.create({ ...input, email: normalizeEmail(input.email), termsAcceptedAt: new Date() }));
  }

  async update(id: string, patch: Partial<Pick<User, 'name' | 'passwordHash' | 'emailVerifiedAt' | 'lastLoginAt' | 'disabledAt' | 'role' | 'llmModel'>>) {
    await this.users.update(id, patch);
  }

  async delete(id: string) {
    await this.users.delete(id);
  }
}
