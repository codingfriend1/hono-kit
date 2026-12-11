import { createRoute, z } from '@hono/zod-openapi'
import { problemDetailsResponse } from 'hono-problem-details/openapi'
import { and, eq, getTableColumns, getTableName } from 'drizzle-orm'
import { createSchemaFactory } from 'drizzle-orm/zod'
import { currentUser, requireAuth } from './auth.js'
import { problems } from './errors.js'
import { pageOf, pageQuery, paginate } from './pagination.js'
import { createRouter } from './router.js'

const { createInsertSchema, createSelectSchema, createUpdateSchema } = createSchemaFactory({
  zodInstance: z,
})

const OPERATIONS = /** @type {const} */ (['list', 'get', 'create', 'update', 'remove'])

/**
 * @template {import('drizzle-orm').Table} T
 * @template {string} [Owner=never]
 * @typedef {object} CrudOptions
 * @property {string} [name] Schema name in the docs. Defaults to the table name in PascalCase.
 * @property {string} [tag] Docs group. Defaults to the plural name.
 * @property {boolean | string[]} [auth] `true` requires sign-in, a list requires one of those roles, `false` makes it public. Defaults to `true`.
 * @property {import('hono').MiddlewareHandler | import('hono').MiddlewareHandler[]} [middleware] More middleware for every route, after the sign-in check, as in `createRoute({ middleware })`. Such as a permission check.
 * @property {Owner} [ownedBy] Column holding the owner's user ID. Rows are scoped to the signed-in user and the column is set on create.
 * @property {Partial<Record<keyof import('drizzle-orm').InferInsertModel<T>, (schema: any) => any>>} [fields] Extra rules for input fields, such as `title: (s) => s.min(1)`.
 * @property {(keyof import('drizzle-orm').InferInsertModel<T>)[]} [readOnly] Fields clients cannot set. `id`, `createdAt`, `updatedAt`, and the owner are always read-only.
 * @property {(typeof OPERATIONS)[number][]} [only] Which routes to create. Defaults to all five.
 * @property {'asc' | 'desc'} [order] List order by ID, which is creation order for UUID v7. Defaults to `desc`.
 * @property {{ size?: number, max?: number }} [page] Page size. Defaults to 20, at most 100.
 */

/** @param {string} value */
const pascal = (value) =>
  value.replace(/(^|[_-\s])(\w)/g, (_, __, char) => char.toUpperCase()).replace(/s$/, '')

/**
 * Create, read, update, delete, and list routes for a table, with validation,
 * OpenAPI docs, cursor pagination, and optional per-user ownership.
 * The table needs a UUID v7 `id` primary key, such as the `id()` column helper.
 *
 * @template {import('drizzle-orm').Table} T
 * @template {string} [Owner=never]
 * @param {T} table
 * @param {CrudOptions<T, Owner>} [options]
 * @returns {import('@hono/zod-openapi').OpenAPIHono<import('hono').Env, import('./crud.types.js').CrudSchema<T, Owner>, '/'>}
 */
export function crud(table, options = {}) {
  const name = options.name ?? pascal(getTableName(table))
  const tag = options.tag ?? `${name}s`
  const columns = /** @type {Record<string, import('drizzle-orm').Column>} */ (
    getTableColumns(table)
  )
  const ownedBy = options.ownedBy
  const only = options.only ?? OPERATIONS
  const order = options.order ?? 'desc'

  const hidden = [
    'id',
    'createdAt',
    'updatedAt',
    ...(ownedBy ? [ownedBy] : []),
    ...(options.readOnly ?? []),
  ]
  const omit = /** @type {any} */ (
    Object.fromEntries(hidden.filter((key) => key in columns).map((key) => [key, true]))
  )
  const refine = /** @type {any} */ (options.fields ?? {})

  // Dates are sent as ISO 8601 strings.
  const dates = Object.fromEntries(
    Object.entries(columns)
      .filter(([, column]) => column.dataType.startsWith('object date'))
      .map(([key, column]) => [
        key,
        column.notNull ? z.iso.datetime() : z.iso.datetime().nullable(),
      ]),
  )
  const Item = /** @type {z.ZodObject} */ (createSelectSchema(table)).extend(dates).openapi(name)
  const Create = /** @type {z.ZodObject} */ (createInsertSchema(table, refine))
    .omit(omit)
    .openapi(`Create${name}`)
  const Update = /** @type {z.ZodObject} */ (createUpdateSchema(table, refine))
    .omit(omit)
    .refine((value) => Object.keys(value).length > 0, 'Send at least one field')
    .openapi(`Update${name}`)
  const Params = z.object({ id: z.string().openapi({ param: { name: 'id', in: 'path' } }) })

  const id = columns.id
  const auth = options.auth ?? true
  const extra = [options.middleware ?? []].flat()
  const guard =
    auth === false
      ? { middleware: extra }
      : {
          security: [{ session: [] }],
          middleware: [requireAuth(...(Array.isArray(auth) ? auth : [])), ...extra],
        }
  const json = (/** @type {z.ZodType} */ schema) => ({
    content: { 'application/json': { schema } },
  })
  const errors = {
    ...(auth !== false && { 401: problemDetailsResponse(401) }),
    ...((Array.isArray(auth) || extra.length > 0) && { 403: problemDetailsResponse(403) }),
    422: problemDetailsResponse(422),
  }
  const missing = { 404: problemDetailsResponse(404) }

  /** @param {import('hono').Context} c */
  const owner = (c) => (ownedBy ? eq(columns[ownedBy], currentUser(c).id) : undefined)
  /** @param {import('hono').Context} c @param {string} value */
  const byId = (c, value) => and(eq(id, value), owner(c))
  /** @param {string} value */
  const notFound = (value) =>
    problems.create('NOT_FOUND', { detail: `${name} ${value} does not exist` })

  const router = /** @type {any} */ (createRouter())
  if (auth !== false) {
    router.openAPIRegistry.registerComponent('securitySchemes', 'session', {
      type: 'apiKey',
      in: 'cookie',
      name: 'better-auth.session_token',
      description: 'Session cookie set by signing in',
    })
  }
  const t = /** @type {any} */ (table)

  if (only.includes('list')) {
    const route = createRoute({
      ...guard,
      method: 'get',
      path: '/',
      tags: [tag],
      summary: `List ${tag.toLowerCase()}`,
      request: { query: pageQuery(options.page) },
      responses: {
        200: { description: `A page of ${tag.toLowerCase()}`, ...json(pageOf(Item)) },
        ...errors,
      },
    })
    router.openapi(route, async (/** @type {any} */ c) => {
      const { limit, cursor } = c.req.valid('query')
      const page = await paginate(c.var.db.select().from(t), {
        column: id,
        limit,
        cursor,
        order,
        filter: owner(c),
      })
      return c.json(page, 200)
    })
  }

  if (only.includes('create')) {
    const route = createRoute({
      ...guard,
      method: 'post',
      path: '/',
      tags: [tag],
      summary: `Create a ${name.toLowerCase()}`,
      request: { body: { required: true, ...json(Create) } },
      responses: { 201: { description: 'Created', ...json(Item) }, ...errors },
    })
    router.openapi(route, async (/** @type {any} */ c) => {
      const values = { ...c.req.valid('json'), ...(ownedBy && { [ownedBy]: currentUser(c).id }) }
      const [row] = await c.var.db.insert(t).values(values).returning()
      return c.json(row, 201)
    })
  }

  if (only.includes('get')) {
    const route = createRoute({
      ...guard,
      method: 'get',
      path: '/{id}',
      tags: [tag],
      summary: `Get a ${name.toLowerCase()}`,
      request: { params: Params },
      responses: {
        200: { description: `The ${name.toLowerCase()}`, ...json(Item) },
        ...missing,
        ...errors,
      },
    })
    router.openapi(route, async (/** @type {any} */ c) => {
      const { id: value } = c.req.valid('param')
      const [row] = await c.var.db.select().from(t).where(byId(c, value))
      if (!row) throw notFound(value)
      return c.json(row, 200)
    })
  }

  if (only.includes('update')) {
    const route = createRoute({
      ...guard,
      method: 'patch',
      path: '/{id}',
      tags: [tag],
      summary: `Update a ${name.toLowerCase()}`,
      request: { params: Params, body: { required: true, ...json(Update) } },
      responses: { 200: { description: 'Updated', ...json(Item) }, ...missing, ...errors },
    })
    router.openapi(route, async (/** @type {any} */ c) => {
      const { id: value } = c.req.valid('param')
      const [row] = await c.var.db
        .update(t)
        .set(c.req.valid('json'))
        .where(byId(c, value))
        .returning()
      if (!row) throw notFound(value)
      return c.json(row, 200)
    })
  }

  if (only.includes('remove')) {
    const route = createRoute({
      ...guard,
      method: 'delete',
      path: '/{id}',
      tags: [tag],
      summary: `Delete a ${name.toLowerCase()}`,
      request: { params: Params },
      responses: { 204: { description: 'Deleted' }, ...missing, ...errors },
    })
    router.openapi(route, async (/** @type {any} */ c) => {
      const { id: value } = c.req.valid('param')
      const [row] = await c.var.db.delete(t).where(byId(c, value)).returning({ id })
      if (!row) throw notFound(value)
      return c.body(null, 204)
    })
  }

  return router
}
