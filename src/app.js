import { createRoute, z } from '@hono/zod-openapi'
import { problemDetailsResponse } from 'hono-problem-details/openapi'
import { bodyLimit } from 'hono/body-limit'
import { cors } from 'hono/cors'
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'
import { handleAuthRequest } from './auth.js'
import { baseConfig, defineConfig } from './config.js'
import { docsPage } from './docs.js'
import { errorHandler, notFoundHandler, problems } from './errors.js'
import { requestLogger, serializeError } from './logger.js'
import { rateLimit as rateLimiter } from './rate-limit.js'
import { createRouter } from './router.js'

/** Test hook: a database to use instead of connecting through the adapter. */
export const TEST_DB = Symbol.for('hono-kit.test-db')

/**
 * @template {import('./types.js').Routes} R
 * @typedef {object} AppOptions
 * @property {import('./d1.js').DatabaseAdapter} db From `database()` in `/d1` or `/neon`.
 * @property {R} routes Feature routers by path, such as `{ '/notes': notesRoutes }`.
 * @property {import('./auth.js').AuthPreset} [auth] From `passwordless()`.
 * @property {import('zod').ZodRawShape} [config] Extra settings to validate, such as `{ STRIPE_KEY: z.string() }`.
 * @property {{ binding?: string, paths?: string[] } | false} [rateLimit] Edge rate limiting. Defaults to the `RATE_LIMITER` binding on every route.
 * @property {number} [maxBodySize] Largest request body in bytes. Defaults to 1 MB.
 * @property {{ title?: string, version?: string }} [docs] OpenAPI document info.
 */

const Health = z.object({ status: z.literal('ok') }).openapi('HealthStatus')

/**
 * Assembles an API: request IDs, logging, security headers, CORS, body limits,
 * Problem Details errors, health checks, database, auth, rate limits, and docs,
 * then mounts your feature routers.
 *
 * @template {import('./types.js').Routes} R
 * @param {AppOptions<R>} options
 * @returns {import('@hono/zod-openapi').OpenAPIHono<import('./types.js').KitEnv, import('./types.js').MountedSchema<R> | import('./app.types.js').HealthSchema, '/'>}
 */
export function createApp(options) {
  const { db: adapter, auth, routes, maxBodySize = 1024 * 1024 } = options
  const getConfig = defineConfig({ ...baseConfig, ...auth?.config, ...options.config })
  const app = createRouter()

  app.onError(errorHandler)
  app.notFound(notFoundHandler)

  app.use(requestId())
  app.use(async (c, next) => {
    c.set('config', /** @type {any} */ (getConfig(c.env)))
    await next()
  })
  app.use(requestLogger((c) => c.var.config.LOG_LEVEL))
  app.use(secureHeaders())
  app.use((c, next) => cors({ origin: c.var.config.ALLOWED_ORIGINS, credentials: true })(c, next))
  app.use(
    bodyLimit({
      maxSize: maxBodySize,
      onError: () => {
        throw problems.create('PAYLOAD_TOO_LARGE', {
          detail: `The request body is larger than ${Math.round(maxBodySize / 1024)} KB`,
        })
      },
    }),
  )

  // One database connection per request, released when the response is done.
  app.use(async (c, next) => {
    const testDb = /** @type {any} */ (c.env)[TEST_DB]
    const { db, close } = testDb
      ? { db: testDb, close: async () => {} }
      : await adapter.connect(c.env)
    c.set('db', db)
    if (auth) {
      let instance = /** @type {any} */ (undefined)
      c.set(
        /** @type {any} */ ('auth'),
        () => (instance ??= auth.create({ db, env: c.env, config: c.var.config, adapter })),
      )
    }
    try {
      await next()
    } finally {
      await close()
    }
  })

  if (options.rateLimit !== false) {
    const limiter = rateLimiter(options.rateLimit)
    for (const path of options.rateLimit?.paths ?? ['*']) app.use(path, limiter)
  }

  if (auth) app.on(['GET', 'POST'], `${auth.basePath}/*`, (c) => handleAuthRequest(c))

  const docsEnabled = /** @type {import('hono').MiddlewareHandler<import('./types.js').KitEnv>} */ (
    async (c, next) => {
      if (!c.var.config.DOCS_ENABLED) return notFoundHandler()
      await next()
    }
  )
  app.openAPIRegistry.registerComponent('securitySchemes', 'session', {
    type: 'apiKey',
    in: 'cookie',
    name: 'better-auth.session_token',
    description: 'Session cookie set by signing in',
  })
  app.use('/openapi.json', docsEnabled)
  app.doc31('/openapi.json', (c) => ({
    openapi: '3.1.0',
    info: {
      title: options.docs?.title ?? c.var.config.APP_NAME,
      version: options.docs?.version ?? '1.0.0',
    },
  }))
  app.get('/docs', docsEnabled, (c) =>
    c.html(
      docsPage([
        { title: 'API', url: '/openapi.json' },
        ...(auth ? [{ title: 'Auth', url: `${auth.basePath}/open-api/generate-schema` }] : []),
      ]),
    ),
  )

  const json = { 'application/json': { schema: Health } }
  app.openapi(
    createRoute({
      method: 'get',
      path: '/health',
      tags: ['Health'],
      summary: 'Liveness: the Worker is running',
      responses: { 200: { description: 'Running', content: json } },
    }),
    (c) => c.json({ status: /** @type {const} */ ('ok') }, 200),
  )
  app.openapi(
    createRoute({
      method: 'get',
      path: '/ready',
      tags: ['Health'],
      summary: 'Readiness: the database answers',
      responses: { 200: { description: 'Ready', content: json }, 503: problemDetailsResponse(503) },
    }),
    async (c) => {
      try {
        await adapter.ping(c.var.db)
      } catch (error) {
        c.var.logger.error('database unreachable', serializeError(error))
        throw problems.create('UNAVAILABLE', { detail: 'Database unreachable' })
      }
      return c.json({ status: /** @type {const} */ ('ok') }, 200)
    },
  )

  for (const [path, router] of Object.entries(routes)) app.route(path, router)
  return /** @type {any} */ (app)
}
