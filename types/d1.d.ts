/// <reference path="./d1.register.d.ts" />
export * from './db/columns.sqlite.js';
export * from './db/auth-tables.sqlite.js';
/**
 * Database adapter for a D1 binding.
 *
 * @example app.use(database(d1()))
 * @example app.use(database(d1({ relations }))) // relations from Drizzle's defineRelations()
 *
 * @param {{ binding?: string, relations?: import('drizzle-orm').AnyRelations }} [options]
 *   `relations` turns on Drizzle's relational queries, `c.var.db.query`.
 * @returns {import('./middleware.js').DatabaseAdapter}
 */
export declare const d1: ({ binding, relations }?: {
    binding?: string;
    relations?: import('drizzle-orm').AnyRelations;
}) => import('./middleware.js').DatabaseAdapter;
