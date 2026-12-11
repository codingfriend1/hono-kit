import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'

/**
 * In-memory Postgres (PGlite) with your migrations applied. Stands in for Neon in tests.
 *
 * @template {import('drizzle-orm').AnyRelations} [R=import('drizzle-orm').EmptyRelations]
 * @param {{ migrationsFolder?: string, relations?: R }} [options]
 *   Pass the same `relations` as the app's adapter.
 */
export async function testDatabase({ migrationsFolder = 'drizzle', relations } = {}) {
  const db = drizzle({ client: new PGlite(), relations })
  await migrate(db, { migrationsFolder })
  return db
}
