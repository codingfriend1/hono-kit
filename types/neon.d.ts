/// <reference path="./neon.register.d.ts" />
export * from './db/columns.pg.js';
export * from './db/auth-tables.pg.js';
/**
 * Database adapter for a Hyperdrive binding to Neon.
 *
 * @example app.use(database(neon()))
 *
 * Hyperdrive pools connections globally,
 * so a client per request is fast.
 *
 * @param {{ binding?: string, relations?: import('drizzle-orm').AnyRelations }} [options]
 *   `relations` turns on Drizzle's relational queries, `c.var.db.query`.
 * @returns {import('./middleware.js').DatabaseAdapter}
 */
export declare const neon: ({ binding, relations }?: {
    binding?: string;
    relations?: import('drizzle-orm').AnyRelations;
}) => import('./middleware.js').DatabaseAdapter;
