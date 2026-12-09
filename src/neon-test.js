import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'

/**
 * In-memory Postgres (PGlite) with your migrations applied. Stands in for Neon in tests.
 *
 * @param {{ migrationsFolder?: string }} [options]
 */
export async function testDatabase({ migrationsFolder = 'drizzle' } = {}) {
  const db = drizzle({ client: new PGlite() })
  await migrate(db, { migrationsFolder })
  return db
}
