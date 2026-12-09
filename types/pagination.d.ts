import { z } from '@hono/zod-openapi';
/**
 * Query parameters for a page: `?limit=20&cursor=<last id>`.
 *
 * @param {{ size?: number, max?: number }} [options]
 */
export declare const pageQuery: ({ size, max }?: {
    size?: number;
    max?: number;
}) => z.ZodObject<{
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/**
 * Response schema for a page of items.
 *
 * @template {z.ZodType} T
 * @param {T} item
 */
export declare const pageOf: <T extends z.ZodType>(item: T) => z.ZodObject<{
    items: z.ZodArray<T>;
    nextCursor: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
/**
 * Cursor pagination over a unique, sortable column, such as a UUID v7 `id`.
 * Fetches one extra row to know whether another page exists.
 *
 * @template {Record<string, any>} Row
 * @param {{ where: (condition: any) => { orderBy: (order: any) => { limit: (n: number) => PromiseLike<Row[]> } } }} query
 *   A select query before `.where()`, such as `db.select().from(table)`.
 * @param {object} options
 * @param {import('drizzle-orm').Column} options.column The cursor column.
 * @param {string} [options.key] The row property holding the cursor value. Defaults to `id`.
 * @param {number} options.limit
 * @param {string} [options.cursor]
 * @param {import('drizzle-orm').SQL} [options.filter] Extra condition, such as the owner.
 * @param {'asc' | 'desc'} [options.order]
 * @returns {Promise<{ items: Row[], nextCursor: string | null }>}
 */
export declare function paginate<Row extends Record<string, any>>(query: {
    where: (condition: any) => {
        orderBy: (order: any) => {
            limit: (n: number) => PromiseLike<Row[]>;
        };
    };
}, { column, key, limit, cursor, filter, order }: {
    column: import('drizzle-orm').Column;
    key?: string;
    limit: number;
    cursor?: string;
    filter?: import('drizzle-orm').SQL;
    order?: 'asc' | 'desc';
}): Promise<{
    items: Row[];
    nextCursor: string | null;
}>;
