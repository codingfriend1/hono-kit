import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import type { AnyRelations, EmptyRelations } from 'drizzle-orm'
import type { Register } from './types.js'

/** The relations an app registers (see the README), for typed `c.var.db.query`. */
type Relations = Register extends { relations: infer R extends AnyRelations } ? R : EmptyRelations

declare module './types.js' {
  interface Register {
    db: NodePgDatabase<Relations>
  }
}
