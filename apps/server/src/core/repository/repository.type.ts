import type { Database } from '@hireline/database/schema';

type RepositoryName = keyof Database['query'];

type FindFirstArgs<TName extends RepositoryName> = Parameters<
  Database['query'][TName]['findFirst']
>[0];
type FindManyArgs<TName extends RepositoryName> = Parameters<
  Database['query'][TName]['findMany']
>[0];

export type { FindFirstArgs, FindManyArgs, RepositoryName };
