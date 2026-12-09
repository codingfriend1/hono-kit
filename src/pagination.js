import { z } from '@hono/zod-openapi'
import { and, asc, desc, gt, lt } from 'drizzle-orm'

/**
 * Query parameters for a page: `?limit=20&cursor=<last id>`.
 *
 * @param {{ size?: number, max?: number }} [options]
 */
export const pageQuery = ({ size = 20, max = 100 } = {}) =>
  z.object({
    limit: z.coerce.number().int().min(1).max(max).default(size),
    cursor: z
      .string()
      .optional()
      .openapi({ description: 'The `nextCursor` from the previous page' }),
  })

/**
 * Response schema for a page of items.
 *
 * @template {z.ZodType} T
 * @param {T} item
 */
export const pageOf = (item) =>
  z.object({
    items: z.array(item),
    nextCursor: z
      .string()
      .nullable()
      .openapi({ description: 'Pass as `cursor` to get the next page, or null on the last page' }),
  })

/**
 * Cursor pagination over a unique, sortable column, such as a UUID v7 `id`.
 * Fetches one extra row to know whether another page exists.
 *
 * @template {Record<string, any>} Row
 * @param {{ where: (condition: any) => { orderBy: (order: any) => { limit: (n: number) => PromiseLike<Row[]> } } }} query
 *   A select query before `.where()`, such as `db.select().from(table)`.
 * @param {object} options
 * @param {import('drizzle-orm').Column} options.column The cursor column.
 * @param {string} [options.key] The row property holding the cursor value. Defaults to `id`.
 * @param {number} options.limit
 * @param {string} [options.cursor]
 * @param {import('drizzle-orm').SQL} [options.filter] Extra condition, such as the owner.
 * @param {'asc' | 'desc'} [options.order]
 * @returns {Promise<{ items: Row[], nextCursor: string | null }>}
 */
export async function paginate(
  query,
  { column, key = 'id', limit, cursor, filter, order = 'desc' },
) {
  const after = cursor ? (order === 'asc' ? gt(column, cursor) : lt(column, cursor)) : undefined
  const rows = await query
    .where(and(filter, after))
    .orderBy(order === 'asc' ? asc(column) : desc(column))
    .limit(limit + 1)
  const items = rows.slice(0, limit)
  const last = items.at(-1)
  return { items, nextCursor: rows.length > limit && last ? String(last[key]) : null }
}
