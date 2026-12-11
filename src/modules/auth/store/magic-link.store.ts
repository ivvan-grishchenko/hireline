import type { Database } from '@hireline/database/schema';
import type { MagicLinkRecord, MagicLinkStore } from '@nestjs/authentication';

import { magicLinks } from '@hireline/database/schema';
import { withoutNulls } from '@hireline/database/utils';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationStorage } from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';

import type { IStoreService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';

@Injectable()
export class MagicLinkAuthStore implements MagicLinkStore {
  constructor(
    @Inject(AUTH_INJECT.STORE_SERVICE)
    private readonly storeService: IStoreService,

    @InjectDrizzle() private readonly db: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ magicLinks: this });
  }

  async saveMagicLink(record: MagicLinkRecord): Promise<void> {
    await this.db.insert(magicLinks).values(record);
    await this.storeService.trim(magicLinks, record.createdAt);
  }

  async consumeMagicLink(id: string): Promise<MagicLinkRecord | undefined> {
    // DELETE … RETURNING: of two requests with the same link, one gets the row.
    const [row] = await this.db.delete(magicLinks).where(eq(magicLinks.id, id)).returning();
    return row && withoutNulls(row);
  }
}
