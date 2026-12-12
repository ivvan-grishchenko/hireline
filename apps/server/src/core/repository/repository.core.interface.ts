import type { SQL } from 'drizzle-orm';

import type { FindFirstArgs, FindManyArgs, RepositoryName } from './repository.type';

export interface IRepositoryCore<TEntity, TCreate, TUpdate, TName extends RepositoryName> {
  count(where?: SQL): Promise<number>;
  create(data: TCreate): Promise<TEntity>;
  delete(where?: SQL): Promise<void>;
  findFirst(args?: FindFirstArgs<TName>): Promise<TEntity | null>;
  findMany(args?: FindManyArgs<TName>): Promise<TEntity[]>;
  update(where: SQL, data: TUpdate): Promise<TEntity[]>;
}
