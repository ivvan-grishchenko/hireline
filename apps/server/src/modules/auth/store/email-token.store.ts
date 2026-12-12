import type { Database } from '@hireline/database/schema';
import type { EmailTokenPurpose, EmailTokenRecord, EmailTokenStore } from '@nestjs/authentication';

import { emailTokens } from '@hireline/database/schema';
import { withoutNulls } from '@hireline/database/utils';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationStorage } from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq } from 'drizzle-orm';

import type { IStoreService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';

@Injectable()
export class EmailTokenAuthStore implements EmailTokenStore {
  constructor(
    @Inject(AUTH_INJECT.STORE_SERVICE)
    private readonly storeService: IStoreService,

    @InjectDrizzle() private readonly db: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ emailTokens: this });
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    await this.db.insert(emailTokens).values(record);
    await this.storeService.trim(emailTokens, record.createdAt);
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    const [row] = await this.db
      .delete(emailTokens)
      .where(and(eq(emailTokens.id, id), eq(emailTokens.purpose, purpose)))
      .returning();

    return row && withoutNulls(row);
  }

  async deleteUserEmailTokens(userId: string, purpose: EmailTokenPurpose): Promise<void> {
    await this.db
      .delete(emailTokens)
      .where(and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose)));
  }
}
