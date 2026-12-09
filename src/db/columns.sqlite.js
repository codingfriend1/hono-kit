import { snakeCase, text, integer } from 'drizzle-orm/sqlite-core'
import { v7 as uuidv7 } from 'uuid'

export { text, integer, real, blob, index, uniqueIndex, foreignKey } from 'drizzle-orm/sqlite-core'

/** Defines a table. Write column names in camelCase; they are stored in snake_case. */
export const table = snakeCase.table

/** Text primary key filled with a time-sortable UUID v7. */
export const id = () => text().primaryKey().$defaultFn(uuidv7)

export const boolean = () => integer({ mode: 'boolean' })

/** Stored as Unix milliseconds, read as a `Date`. */
export const timestamp = () => integer({ mode: 'timestamp_ms' })

/** A number that may exceed 32 bits, such as Unix milliseconds. */
export const bigint = () => integer()

/** Stored as JSON text. */
export const json = () => text({ mode: 'json' })

/** `createdAt` and `updatedAt`, filled automatically. */
export const timestamps = () => ({
  createdAt: timestamp()
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: timestamp()
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date()),
})
