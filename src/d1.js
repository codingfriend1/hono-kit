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
 * Database adapter for a D1 binding.
 *
 * @example app.use(database(d1()))
 *
 * @param {{ binding?: string }} [options]
 * @returns {import('./middleware.js').DatabaseAdapter}
 */
export const d1 = ({ binding = 'DB' } = {}) => ({
  provider: 'sqlite',
  tables: authTables,
  connect: async (env) => ({ db: drizzle(env[binding]), close: async () => {} }),
  ping: (db) => db.run(sql`select 1`),
})
