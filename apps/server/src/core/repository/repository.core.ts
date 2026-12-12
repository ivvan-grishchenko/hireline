import type { Database } from '@hireline/database/schema';
import type { InferInsertModel, InferSelectModel, SQL } from 'drizzle-orm';
import type { PgTable, PgUpdateSetSource } from 'drizzle-orm/pg-core';

import type { IRepositoryCore } from './repository.core.interface';
import type { FindFirstArgs, FindManyArgs, RepositoryName } from './repository.type';

type InsertModel<TTable extends PgTable> = InferInsertModel<TTable>;
type SelectModel<TTable extends PgTable> = InferSelectModel<TTable>;
type UpdateModel<TTable extends PgTable> = PgUpdateSetSource<TTable>;

abstract class RepositoryCore<
  TTable extends PgTable,
  TName extends RepositoryName,
  TCreate extends InsertModel<TTable> = InsertModel<TTable>,
  TUpdate extends UpdateModel<TTable> = UpdateModel<TTable>,
> implements IRepositoryCore<SelectModel<TTable>, TCreate, TUpdate, TName> {
  protected constructor(
    protected readonly db: Database,
    protected readonly table: TTable,
    protected readonly name: TName,
  ) {}

  async count(where?: SQL): Promise<number> {
    return this.db.$count(this.table, where);
  }

  async create(data: TCreate): Promise<SelectModel<TTable>> {
    const [row] = (await this.db
      .insert(this.table)
      .values(data)
      .returning()) as unknown as SelectModel<TTable>[];

    if (!row) throw new Error(`Insert into "${this.name}" returned no row`);

    return row;
  }

  async delete(where?: SQL): Promise<void> {
    await this.db.delete(this.table).where(where);
  }

  async findFirst(args?: FindFirstArgs<TName>): Promise<SelectModel<TTable> | null> {
    const result = await this.model.findFirst(args);

    return result ?? null;
  }

  async findMany(args?: FindManyArgs<TName>): Promise<SelectModel<TTable>[]> {
    return this.model.findMany(args);
  }

  async update(where: SQL, data: TUpdate): Promise<SelectModel<TTable>[]> {
    return (await this.db
      .update(this.table)
      .set(data)
      .where(where)
      .returning()) as unknown as SelectModel<TTable>[];
  }

  /** Drizzle cannot index `db.query` by a generic key, so the cast is localized here. */
  private get model(): {
    findFirst(args?: FindFirstArgs<TName>): Promise<SelectModel<TTable> | undefined>;
    findMany(args?: FindManyArgs<TName>): Promise<SelectModel<TTable>[]>;
  } {
    return this.db.query[this.name] as unknown as {
      findFirst(args?: FindFirstArgs<TName>): Promise<SelectModel<TTable> | undefined>;
      findMany(args?: FindManyArgs<TName>): Promise<SelectModel<TTable>[]>;
    };
  }
}

export { RepositoryCore };
