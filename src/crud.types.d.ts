import type { InferInsertModel, InferSelectModel, Table } from 'drizzle-orm'
import type { JSONParsed } from 'hono/utils/types'

type Row<T extends Table> = JSONParsed<InferSelectModel<T>>
type Input<T extends Table, Owner extends string> = Omit<
  InferInsertModel<T>,
  'id' | 'createdAt' | 'updatedAt' | Owner
>
type Param = { param: { id: string } }

/** Route types for `crud()`, used by the `hc` client. */
export type CrudSchema<T extends Table, Owner extends string> = {
  '/': {
    $get: {
      input: { query: { limit?: string | string[]; cursor?: string | string[] } }
      output: { items: Row<T>[]; nextCursor: string | null }
      outputFormat: 'json'
      status: 200
    }
    $post: { input: { json: Input<T, Owner> }; output: Row<T>; outputFormat: 'json'; status: 201 }
  }
  '/:id': {
    $get: { input: Param; output: Row<T>; outputFormat: 'json'; status: 200 }
    $patch: {
      input: Param & { json: Partial<Input<T, Owner>> }
      output: Row<T>
      outputFormat: 'json'
      status: 200
    }
    $delete: { input: Param; output: {}; outputFormat: string; status: 204 }
  }
}
