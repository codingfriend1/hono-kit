/// <reference path="./d1.register.d.ts" />
export * from './db/columns.sqlite.js';
export * from './db/auth-tables.sqlite.js';
export type DatabaseAdapter = {
    provider: 'sqlite' | 'pg';
    /**
     * Auth tables for Better Auth
     */
    tables: Record<string, any>;
    connect: (env: Record<string, any>) => Promise<{
        db: any;
        close: () => Promise<void>;
    }>;
    ping: (db: any) => Promise<unknown>;
};
/**
 * @typedef {object} DatabaseAdapter
 * @property {'sqlite' | 'pg'} provider
 * @property {Record<string, any>} tables Auth tables for Better Auth
 * @property {(env: Record<string, any>) => Promise<{ db: any, close: () => Promise<void> }>} connect
 * @property {(db: any) => Promise<unknown>} ping
 */
/**
 * Connects to a D1 binding.
 *
 * @param {{ binding?: string }} [options]
 * @returns {DatabaseAdapter}
 */
export declare const database: ({ binding }?: {
    binding?: string;
}) => DatabaseAdapter;
