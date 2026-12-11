declare const OPERATIONS: readonly ['list', 'get', 'create', 'update', 'remove'];
export type CrudOptions<T extends import('drizzle-orm').Table, Owner extends string = never> = {
    /**
     * Schema name in the docs. Defaults to the table name in PascalCase.
     */
    name?: string;
    /**
     * Docs group. Defaults to the plural name.
     */
    tag?: string;
    /**
     * `true` requires sign-in, a list requires one of those roles, `false` makes it public. Defaults to `true`.
     */
    auth?: boolean | string[];
    /**
     * More middleware for every route, after the sign-in check, as in `createRoute({ middleware })`. Such as a permission check.
     */
    middleware?: import('hono').MiddlewareHandler | import('hono').MiddlewareHandler[];
    /**
     * Column holding the owner's user ID. Rows are scoped to the signed-in user and the column is set on create.
     */
    ownedBy?: Owner;
    /**
     * Extra rules for input fields, such as `title: (s) => s.min(1)`.
     */
    fields?: Partial<Record<keyof import('drizzle-orm').InferInsertModel<T>, (schema: any) => any>>;
    /**
     * Fields clients cannot set. `id`, `createdAt`, `updatedAt`, and the owner are always read-only.
     */
    readOnly?: (keyof import('drizzle-orm').InferInsertModel<T>)[];
    /**
     * Which routes to create. Defaults to all five.
     */
    only?: (typeof OPERATIONS)[number][];
    /**
     * List order by ID, which is creation order for UUID v7. Defaults to `desc`.
     */
    order?: 'asc' | 'desc';
    /**
     * Page size. Defaults to 20, at most 100.
     */
    page?: {
        size?: number;
        max?: number;
    };
};
/**
 * Create, read, update, delete, and list routes for a table, with validation,
 * OpenAPI docs, cursor pagination, and optional per-user ownership.
 * The table needs a UUID v7 `id` primary key, such as the `id()` column helper.
 *
 * @template {import('drizzle-orm').Table} T
 * @template {string} [Owner=never]
 * @param {T} table
 * @param {CrudOptions<T, Owner>} [options]
 * @returns {import('@hono/zod-openapi').OpenAPIHono<import('hono').Env, import('./crud.types.js').CrudSchema<T, Owner>, '/'>}
 */
export declare function crud<T extends import('drizzle-orm').Table, Owner extends string = never>(table: T, options?: CrudOptions<T, Owner>): import('@hono/zod-openapi').OpenAPIHono<import('hono').Env, import('./crud.types.js').CrudSchema<T, Owner>, '/'>;
export {};
