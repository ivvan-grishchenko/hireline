import type { emailTokens, magicLinks, oidcLogins } from '@hireline/database/schema';

export interface IStoreService {
  trim(table: typeof magicLinks | typeof oidcLogins | typeof emailTokens, now: Date): Promise<void>;
}
