/// <reference path="./neon.register.d.ts" />
/**
 * Neon (Postgres) through Cloudflare Hyperdrive: column helpers, auth tables, and the database adapter.
 * Re-export this module from your project's `src/db.js`.
 */
import { Client } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { sql } from 'drizzle-orm'

export * from './db/columns.pg.js'
export * from './db/auth-tables.pg.js'
import { authTables } from './db/auth-tables.pg.js'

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
export const neon = ({ binding = 'HYPERDRIVE', relations } = {}) => ({
  provider: 'pg',
  tables: authTables,
  connect: async (env) => {
    const client = new Client({ connectionString: env[binding].connectionString })
    await client.connect()
    return { db: drizzle({ client, relations }), close: () => client.end() }
  },
  ping: (db) => db.execute(sql`select 1`),
})
