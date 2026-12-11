import { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/node-sqlite'
import { migrate } from 'drizzle-orm/node-sqlite/migrator'

/**
 * In-memory SQLite (node:sqlite) with your migrations applied. Stands in for D1 in tests.
 *
 * @template {import('drizzle-orm').AnyRelations} [R=import('drizzle-orm').EmptyRelations]
 * @param {{ migrationsFolder?: string, relations?: R }} [options]
 *   Pass the same `relations` as the app's adapter.
 */
export async function testDatabase({ migrationsFolder = 'drizzle', relations } = {}) {
  const db = drizzle({ client: new DatabaseSync(':memory:'), relations })
  migrate(db, { migrationsFolder })
  return db
}
