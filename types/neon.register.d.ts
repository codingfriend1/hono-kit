import type { NodePgDatabase } from 'drizzle-orm/node-postgres'

declare module './types.js' {
  interface Register {
    db: NodePgDatabase
  }
}
