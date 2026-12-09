import type { DrizzleD1Database } from 'drizzle-orm/d1'

declare module './types.js' {
  interface Register {
    db: DrizzleD1Database
  }
}
