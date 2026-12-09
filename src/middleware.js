import { createRoute, z } from '@hono/zod-openapi'
import { problemDetailsResponse } from 'hono-problem-details/openapi'
import { bodyLimit as honoBodyLimit } from 'hono/body-limit'
import { cors as honoCors } from 'hono/cors'
import { createMiddleware } from 'hono/factory'
import { docsPage } from './docs.js'
import { problems } from './errors.js'
import { serializeError } from './logger.js'
import { createRouter } from './router.js'

/** Test hook: a database to use instead of connecting through the adapter. */
export const TEST_DB = Symbol.for('hono-kit.test-db')

/**
 * @typedef {object} DatabaseAdapter
 * @property {'sqlite' | 'pg'} provider
 * @property {Record<string, any>} tables Auth tables for Better Auth
 * @property {(env: Record<string, any>) => Promise<{ db: any, close: () => Promise<void> }>} connect
 * @property {(db: any) => Promise<unknown>} ping
 */

/**
 * Middleware: opens a database for each request as `c.var.db` and closes it afterward.
 *
 * @example app.use(database(d1()))
 *
 * @param {DatabaseAdapter} adapter From `d1()` or `neon()`.
 */
export const database = (adapter) =>
  createMiddleware(async (c, next) => {
    const testDb = c.env?.[TEST_DB]
    const { db, close } = testDb
      ? { db: testDb, close: async () => {} }
      : await adapter.connect(c.env)
    c.set('db', db)
    c.set(/** @type {any} */ ('databaseAdapter'), adapter)
    try {
      await next()
    } finally {
      await close()
    }
  })

/**
 * Hono's CORS middleware, allowing ALLOWED_ORIGINS from config with credentials by default.
 *
 * @param {Partial<Parameters<typeof honoCors>[0]>} [options] Any Hono CORS options.
 * @returns {import('hono').MiddlewareHandler}
 */
export const cors = (options = {}) => {
  return (c, next) =>
    honoCors({ origin: c.var.config?.ALLOWED_ORIGINS ?? [], credentials: true, ...options })(
      c,
      next,
    )
}

/**
 * Hono's body limit, answering with a 413 problem.
 *
 * @param {{ maxSize?: number }} [options] Bytes. Defaults to 1 MB.
 */
export const bodyLimit = ({ maxSize = 1024 * 1024 } = {}) =>
  honoBodyLimit({
    maxSize,
    onError: () => {
      throw problems.create('PAYLOAD_TOO_LARGE', {
        detail: `The request body is larger than ${Math.round(maxSize / 1024)} KB`,
      })
    },
  })

/**
 * Edge rate limiting with a Workers Rate Limiting binding (`ratelimits` in wrangler.jsonc).
 * Skipped when the binding is missing, as in tests.
 *
 * @param {{ binding?: string, key?: (c: import('hono').Context) => string }} [options]
 *   `key` defaults to the signed-in user, then the client IP.
 */
export const rateLimit = ({ binding = 'RATE_LIMITER', key } = {}) =>
  createMiddleware(async (c, next) => {
    /** @type {{ limit: (options: { key: string }) => Promise<{ success: boolean }> } | undefined} */
    const limiter = c.env?.[binding]
    if (limiter) {
      const id = key ? key(c) : (c.var.user?.id ?? c.req.header('cf-connecting-ip') ?? 'anonymous')
      const { success } = await limiter.limit({ key: id })
      if (!success) {
        throw problems.create('RATE_LIMITED', { detail: 'Too many requests. Try again shortly.' })
      }
    }
    await next()
  })

const Status = z.object({ status: z.literal('ok') }).openapi('HealthStatus')
const ok = { 'application/json': { schema: Status } }

/**
 * Router with `GET /health` (the Worker runs) and `GET /ready` (the database answers).
 *
 * @example app.route('/', health())
 */
export const health = () =>
  createRouter()
    .openapi(
      createRoute({
        method: 'get',
        path: '/health',
        tags: ['Health'],
        summary: 'Liveness: the Worker is running',
        responses: { 200: { description: 'Running', content: ok } },
      }),
      (c) => c.json({ status: /** @type {const} */ ('ok') }, 200),
    )
    .openapi(
      createRoute({
        method: 'get',
        path: '/ready',
        tags: ['Health'],
        summary: 'Readiness: the database answers',
        responses: {
          200: { description: 'Ready', content: ok },
          503: problemDetailsResponse(503),
        },
      }),
      async (c) => {
        /** @type {DatabaseAdapter} */
        const adapter = c.get(/** @type {any} */ ('databaseAdapter'))
        try {
          await adapter.ping(c.var.db)
        } catch (error) {
          c.var.logger?.error('database unreachable', serializeError(error))
          throw problems.create('UNAVAILABLE', { detail: 'Database unreachable' })
        }
        return c.json({ status: /** @type {const} */ ('ok') }, 200)
      },
    )

/**
 * Handler that serves an interactive API reference (Scalar).
 *
 * @example app.get('/docs', apiReference())
 *
 * @param {{ sources?: { title: string, url: string }[] }} [options]
 *   Defaults to `/openapi.json` and Better Auth's schema at `{basePath}/open-api/generate-schema`.
 * @returns {import('hono').Handler}
 */
export const apiReference =
  ({ sources } = {}) =>
  (c) => {
    const authPath = c.var.auth?.options?.basePath ?? '/api/auth'
    return c.html(
      docsPage(
        sources ?? [
          { title: 'API', url: '/openapi.json' },
          { title: 'Auth', url: `${authPath}/open-api/generate-schema` },
        ],
      ),
    )
  }
