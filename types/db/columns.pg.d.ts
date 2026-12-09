export { text, integer, real, index, uniqueIndex, foreignKey } from 'drizzle-orm/pg-core';
/** Defines a table. Write column names in camelCase; they are stored in snake_case. */
export declare const table: import("drizzle-orm/pg-core").PgTableFn<undefined>;
/** Text primary key filled with a time-sortable UUID v7. */
export declare const id: () => import("drizzle-orm/pg-core").SetHasRuntimeDefault<import("drizzle-orm/pg-core").SetIsPrimaryKey<import("drizzle-orm/pg-core").PgTextBuilder<[string, ...string[]]>>>;
export declare const boolean: () => import("drizzle-orm/pg-core").PgBooleanBuilder;
/** Stored as `timestamptz`, read as a `Date`. */
export declare const timestamp: () => import("drizzle-orm/pg-core").PgTimestampBuilder;
/** A number that may exceed 32 bits, such as Unix milliseconds. */
export declare const bigint: () => import("drizzle-orm/pg-core").PgBigInt53Builder;
/** Stored as `jsonb`. */
export declare const json: () => import("drizzle-orm/pg-core").PgJsonbBuilder;
/** `createdAt` and `updatedAt`, filled automatically. */
export declare const timestamps: () => {
    createdAt: import("drizzle-orm/pg-core").SetHasRuntimeDefault<import("drizzle-orm/pg-core").SetNotNull<import("drizzle-orm/pg-core").PgTimestampBuilder>>;
    updatedAt: import("drizzle-orm/pg-core").SetHasDefault<import("drizzle-orm/pg-core").SetHasRuntimeDefault<import("drizzle-orm/pg-core").SetNotNull<import("drizzle-orm/pg-core").PgTimestampBuilder>>>;
};
