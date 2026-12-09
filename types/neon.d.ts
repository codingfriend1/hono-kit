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
 * @param {{ binding?: string }} [options]
 * @returns {import('./middleware.js').DatabaseAdapter}
 */
export declare const neon: ({ binding }?: {
    binding?: string;
}) => import('./middleware.js').DatabaseAdapter;
