import {
  snakeCase,
  text,
  boolean as pgBoolean,
  timestamp as pgTimestamp,
  bigint as pgBigint,
  jsonb,
} from 'drizzle-orm/pg-core'
import { v7 as uuidv7 } from 'uuid'

export { text, integer, real, index, uniqueIndex, foreignKey } from 'drizzle-orm/pg-core'

/** Defines a table. Write column names in camelCase; they are stored in snake_case. */
export const table = snakeCase.table

/** Text primary key filled with a time-sortable UUID v7. */
export const id = () => text().primaryKey().$defaultFn(uuidv7)

export const boolean = () => pgBoolean()

/** Stored as `timestamptz`, read as a `Date`. */
export const timestamp = () => pgTimestamp({ withTimezone: true, mode: 'date' })

/** A number that may exceed 32 bits, such as Unix milliseconds. */
export const bigint = () => pgBigint({ mode: 'number' })

/** Stored as `jsonb`. */
export const json = () => jsonb()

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
