import type { Cache } from 'cache-manager';

import KeyvRedis from '@keyv/redis';
import { vi } from 'vitest';

export const createRedisCacheMock = () => {
  const evalMock = vi.fn<
    (script: string, options: { arguments: string[]; keys: string[] }) => unknown
  >(() => 1);
  const store = Object.create(KeyvRedis.prototype) as KeyvRedis<unknown>;

  Object.defineProperty(store, 'namespace', { value: undefined });
  Object.defineProperty(store, 'createKeyPrefix', { value: (key: string) => key });
  Object.defineProperty(store, 'getClient', { value: async () => ({ eval: evalMock }) });

  return { cache: { stores: [{ store }] } as unknown as Cache, eval: evalMock };
};
