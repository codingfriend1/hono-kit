/// <reference path="./d1.register.d.ts" />
export * from './db/columns.sqlite.js';
export * from './db/auth-tables.sqlite.js';
/**
 * Database adapter for a D1 binding.
 *
 * @example app.use(database(d1()))
 *
 * @param {{ binding?: string }} [options]
 * @returns {import('./middleware.js').DatabaseAdapter}
 */
export declare const d1: ({ binding }?: {
    binding?: string;
}) => import('./middleware.js').DatabaseAdapter;
