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
 * @example app.use(database(d1({ relations }))) // relations from Drizzle's defineRelations()
 *
 * @param {{ binding?: string, relations?: import('drizzle-orm').AnyRelations }} [options]
 *   `relations` turns on Drizzle's relational queries, `c.var.db.query`.
 * @returns {import('./middleware.js').DatabaseAdapter}
 */
export const d1 = ({ binding = 'DB', relations } = {}) => ({
  provider: 'sqlite',
  tables: authTables,
  connect: async (env) => ({ db: drizzle(env[binding], { relations }), close: async () => {} }),
  ping: (db) => db.run(sql`select 1`),
})
