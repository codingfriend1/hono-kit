export { text, integer, real, blob, index, uniqueIndex, foreignKey } from 'drizzle-orm/sqlite-core';
/** Defines a table. Write column names in camelCase; they are stored in snake_case. */
export declare const table: import("drizzle-orm/sqlite-core").SQLiteTableFn<undefined>;
/** Text primary key filled with a time-sortable UUID v7. */
export declare const id: () => import("drizzle-orm").HasRuntimeDefault<import("drizzle-orm").HasDefault<import("drizzle-orm").IsPrimaryKey<import("drizzle-orm/sqlite-core").SQLiteTextBuilder<[string, ...string[]]>>>>;
export declare const boolean: () => import("drizzle-orm/sqlite-core").SQLiteBooleanBuilder;
/** Stored as Unix milliseconds, read as a `Date`. */
export declare const timestamp: () => import("drizzle-orm/sqlite-core").SQLiteTimestampBuilder;
/** A number that may exceed 32 bits, such as Unix milliseconds. */
export declare const bigint: () => import("drizzle-orm/sqlite-core").SQLiteIntegerBuilder;
/** Stored as JSON text. */
export declare const json: () => import("drizzle-orm/sqlite-core").SQLiteTextJsonBuilder;
/** `createdAt` and `updatedAt`, filled automatically. */
export declare const timestamps: () => {
    createdAt: import("drizzle-orm").HasRuntimeDefault<import("drizzle-orm").HasDefault<import("drizzle-orm").NotNull<import("drizzle-orm/sqlite-core").SQLiteTimestampBuilder>>>;
    updatedAt: import("drizzle-orm").HasDefault<import("drizzle-orm").HasRuntimeDefault<import("drizzle-orm").HasDefault<import("drizzle-orm").NotNull<import("drizzle-orm/sqlite-core").SQLiteTimestampBuilder>>>>;
};
