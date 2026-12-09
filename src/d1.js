/// <reference path="./d1.register.d.ts" />
/**
 * Cloudflare D1 (SQLite): column helpers, auth tables, and the database adapter.
 * Re-export this module from your project's `src/db.js`.
 */
import { drizzle } from 'drizzle-orm/d1'
import { sql } from 'drizzle-orm'

export * from './db/columns.sqlite.js'
export * from './db/auth-tables.sqlite.js'
import { authTables } from './db/auth-tables.sqlite.js'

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
export const database = ({ binding = 'DB' } = {}) => ({
  provider: 'sqlite',
  tables: authTables,
  connect: async (env) => ({ db: drizzle(env[binding]), close: async () => {} }),
  ping: (db) => db.run(sql`select 1`),
})
