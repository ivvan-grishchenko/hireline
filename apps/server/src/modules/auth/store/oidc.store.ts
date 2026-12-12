import type { Database } from '@hireline/database/schema';
import type { OidcStateStore, OidcTransaction } from '@nestjs/authentication';

import { oidcLogins } from '@hireline/database/schema';
import { withoutNulls } from '@hireline/database/utils';
// oxlint-disable-next-line typescript/consistent-type-imports
import { AuthenticationStorage } from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';

import type { IStoreService } from '../interface';

import { AUTH_INJECT } from '../auth.enum';

@Injectable()
export class OidcAuthStore implements OidcStateStore {
  constructor(
    @Inject(AUTH_INJECT.STORE_SERVICE)
    private readonly storeService: IStoreService,

    @InjectDrizzle() private readonly db: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ oidcStates: this });
  }

  async saveOidcState({ link, ...login }: OidcTransaction): Promise<void> {
    await this.db
      .insert(oidcLogins)
      .values({ ...login, linkSessionId: link?.sessionId, linkUserId: link?.userId });
    await this.storeService.trim(oidcLogins, login.createdAt);
  }

  async consumeOidcState(state: string): Promise<OidcTransaction | undefined> {
    const [row] = await this.db.delete(oidcLogins).where(eq(oidcLogins.state, state)).returning();

    if (!row) return undefined;

    const { linkUserId, linkSessionId, ...login } = withoutNulls(row);

    return linkUserId && linkSessionId
      ? { ...login, link: { sessionId: linkSessionId, userId: linkUserId } }
      : login;
  }
}
