import { createIsomorphicFn } from '@tanstack/react-start';

// No .server() implementation, so this returns undefined on the server
const getStorage = createIsomorphicFn().client(() => window.sessionStorage);

// Storage can still be blocked or full in the browser
const attempt = <T>(fn: (storage: Storage) => T): T | undefined => {
  try {
    const storage = getStorage();
    return storage && fn(storage);
  } catch {
    return undefined;
  }
};

export const createSessionStore = (key: string) => {
  return {
    clear: () => attempt((s) => s.removeItem(key)),
    get: () => attempt((s) => s.getItem(key)) ?? undefined,
    set: (value: string) => attempt((s) => s.setItem(key, value)),
  };
};
