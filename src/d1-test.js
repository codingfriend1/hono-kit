import { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/node-sqlite'
import { migrate } from 'drizzle-orm/node-sqlite/migrator'

/**
 * In-memory SQLite (node:sqlite) with your migrations applied. Stands in for D1 in tests.
 *
 * @param {{ migrationsFolder?: string }} [options]
 */
export async function testDatabase({ migrationsFolder = 'drizzle' } = {}) {
  const db = drizzle({ client: new DatabaseSync(':memory:') })
  migrate(db, { migrationsFolder })
  return db
}
