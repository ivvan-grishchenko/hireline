import type { Database, emailTokens, magicLinks, oidcLogins } from '@hireline/database/schema';

import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { desc, lte } from 'drizzle-orm';

import type { IStoreService } from '../interface';

@Injectable()
export class StoreService implements IStoreService {
  /** Pending links and logins kept per table: anyone can create them. */
  protected readonly maxPending: number = 100_000;

  constructor(@InjectDrizzle() private readonly db: Database) {}

  async trim(table: typeof magicLinks | typeof oidcLogins | typeof emailTokens, now: Date) {
    await this.db.delete(table).where(lte(table.expiresAt, now));
    const [cutoff] = await this.db
      .select({ expiresAt: table.expiresAt })
      .from(table)
      .orderBy(desc(table.expiresAt))
      .limit(1)
      .offset(this.maxPending);

    if (cutoff) await this.db.delete(table).where(lte(table.expiresAt, cutoff.expiresAt));
  }
}
