import type { CreateUser, UpdateUser, User } from '@hireline/contracts/user';
import type { Database } from '@hireline/database/schema';

import { RepositoryCore } from '@core/repository';
import { userIdentities, users } from '@hireline/database/schema';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';

import type { IUserRepository } from '../interface';

@Injectable()
export class UserRepository
  extends RepositoryCore<typeof users, 'users', CreateUser, UpdateUser>
  implements IUserRepository
{
  constructor(@InjectDrizzle() db: Database) {
    super(db, users, 'users');
  }

  async findByIdentity(provider: string, subject: string): Promise<User | null> {
    const userIdentity = await this.db.query.userIdentities.findFirst({
      columns: { userId: true },
      where: { provider, subject },
    });

    return userIdentity ? this.findFirst({ where: { id: userIdentity.userId } }) : null;
  }

  async linkIdentity(id: string, provider: string, subject: string): Promise<User | null> {
    await this.db.insert(userIdentities).values({ provider, subject, userId: id });

    return this.findFirst({ where: { id } });
  }

  async markEmailVerified(id: string, email: string): Promise<boolean> {
    const row = await this.findFirst({ where: { id } });

    if (!row || row.email !== email) return false;

    await this.db.update(users).set({ emailVerified: true }).where(eq(users.id, id));

    return true;
  }
}
