import type { SignUpDto } from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';
import type { IUserRepository } from '@module/user/interface';

import { users } from '@hireline/database/schema';
import { USER_INJECT } from '@module/user/user.enum';
// oxlint-disable-next-line typescript/consistent-type-imports
import { PasswordHasher } from '@nestjs/authentication';
import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import type { ICredentialsService } from '../interface';

@Injectable()
export class CredentialsService implements ICredentialsService {
  constructor(
    @Inject(USER_INJECT.REPOSITORY)
    private readonly usersRepository: IUserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(body: SignUpDto): Promise<User> {
    const { email, password, ...rest } = body;
    const existingUser = await this.usersRepository.findFirst({ where: { email } });

    if (existingUser) throw new ConflictException('Account already exists');

    const passwordHash = await this.passwordHasher.hash(password);
    return this.usersRepository.create({ ...rest, email, passwordHash });
  }

  async verify(email: string, password: string): Promise<User | null> {
    const found = await this.usersRepository.findFirst({ where: { email } });

    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found?.passwordHash) return null;

    // The cost settings changed since this hash was stored: upgrade it now,
    // while we have the plaintext.
    const passwordNeedsRehash = this.passwordHasher.needsRehash(found.passwordHash);
    if (passwordNeedsRehash) {
      const rehashedPassword = await this.passwordHasher.hash(password);
      await this.usersRepository.update(eq(users.id, found.id), { passwordHash: rehashedPassword });
    }

    return found;
  }
}
