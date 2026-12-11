import type { DrizzleD1Database } from 'drizzle-orm/d1'
import type { AnyRelations, EmptyRelations } from 'drizzle-orm'
import type { Register } from './types.js'

/** The relations an app registers (see the README), for typed `c.var.db.query`. */
type Relations = Register extends { relations: infer R extends AnyRelations } ? R : EmptyRelations

declare module './types.js' {
  interface Register {
    db: DrizzleD1Database<Relations>
  }
}
