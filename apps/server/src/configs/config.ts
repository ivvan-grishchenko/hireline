const CONFIG_TOKENS = {
  APP: 'app',
  DB: 'database',
  GOOGLE: 'google',
  JWT: 'jwt',
  MAIL: 'mail',
  OTEL: 'opentelemetry',
  REDIS: 'redis',
  TOTP: 'totp',
} as const;

type Config<T extends object> = {
  [K in keyof T]: string | undefined;
};

export { CONFIG_TOKENS };
export type { Config };
