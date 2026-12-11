/** A row without its NULL columns: the package's records leave optional fields out. */
type WithoutNulls<T> = { [K in keyof T as null extends T[K] ? never : K]: T[K] } & {
  [K in keyof T as null extends T[K] ? K : never]?: Exclude<T[K], null>;
};

const withoutNulls = <T extends object>(row: T): WithoutNulls<T> => {
  return Object.fromEntries(
    Object.entries(row).filter(([_, value]) => value !== null),
  ) as WithoutNulls<T>;
};

export type { WithoutNulls };
export { withoutNulls };
