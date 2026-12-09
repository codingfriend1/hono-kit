/// <reference path="./neon.register.d.ts" />
export * from './db/columns.pg.js';
export * from './db/auth-tables.pg.js';
/**
 * Connects through a Hyperdrive binding. Hyperdrive pools connections globally,
 * so a client per request is fast.
 *
 * @param {{ binding?: string }} [options]
 * @returns {import('./d1.js').DatabaseAdapter}
 */
export declare const database: ({ binding }?: {
    binding?: string;
}) => import('./d1.js').DatabaseAdapter;
