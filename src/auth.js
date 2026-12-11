import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { problemDetails, problems } from './errors.js'

/** @typedef {import('hono').Context} Context */

/**
 * Better Auth's database option for this request: the Drizzle adapter on `c.var.db`,
 * with the provider and auth tables of the adapter passed to `database()`.
 * Works the same on D1 and Neon. Use after `database()`.
 *
 * @example betterAuth({ database: authDatabase(c), ... })
 *
 * @param {Context} c
 */
export function authDatabase(c) {
  /** @type {import('./middleware.js').DatabaseAdapter | undefined} */
  const adapter = c.get(/** @type {any} */ ('databaseAdapter'))
  if (!adapter) throw new Error('Add app.use(database(...)) before auth')
  return drizzleAdapter(c.var.db, { provider: adapter.provider, schema: adapter.tables })
}

/**
 * Middleware: sets `c.var.auth` to your Better Auth instance for this request.
 * Workers pass env per request, so Better Auth is created per request too, but only when a
 * route first uses it: requests that never touch auth skip the setup. Use after `database()`.
 *
 * @example app.use(auth(createAuth)) // createAuth = (c) => betterAuth({ ... })
 *
 * @param {(c: Context) => any} createAuth
 */
export const auth = (createAuth) =>
  createMiddleware(async (c, next) => {
    /** @type {any} */
    let instance
    const get = () => (instance ??= createAuth(c))
    c.set(
      'auth',
      /** @type {any} */ (
        new Proxy(
          {},
          {
            get: (_, key) => Reflect.get(get(), key),
            has: (_, key) => Reflect.has(get(), key),
          },
        )
      ),
    )
    await next()
  })

/**
 * Router that hands requests to Better Auth, with its errors converted to Problem Details.
 * Mount it at the `basePath` in your Better Auth options.
 *
 * @example app.route('/auth', auth.routes())
 */
auth.routes = () =>
  new Hono().on(['GET', 'POST'], '/*', async (c) => toProblem(await c.var.auth.handler(c.req.raw)))

/** @param {Response} response */
async function toProblem(response) {
  // Redirects (such as a magic link's) and successes pass through untouched.
  if (
    response.status < 400 ||
    !response.headers.get('content-type')?.includes('application/json')
  ) {
    return response
  }
  const body = /** @type {any} */ (await response.json().catch(() => ({})))
  const retryAfter = response.headers.get('x-retry-after')
  throw problemDetails({
    status: /** @type {any} */ (response.status),
    detail: body.message,
    extensions: {
      code: body.code?.toLowerCase().replaceAll('_', '-'),
      ...(retryAfter && { retryAfter: Number(retryAfter) }),
    },
  })
}

/**
 * Loads the session into `c.var.user` and `c.var.session` (null when signed out).
 *
 * @param {Context} c
 */
async function loadSession(c) {
  if (c.var.user === undefined) {
    if (!c.var.auth)
      throw new Error('Add app.use(auth(createAuth)) before routes that need sign-in')
    const result = await c.var.auth.api.getSession({ headers: c.req.raw.headers })
    c.set('user', /** @type {any} */ (result?.user ?? null))
    c.set('session', /** @type {any} */ (result?.session ?? null))
  }
  return c.var.user
}

/** Middleware: loads the session if there is one, so routes can check `c.var.user`. */
export const optionalAuth = () =>
  createMiddleware(async (c, next) => {
    await loadSession(c)
    await next()
  })

/**
 * Middleware: rejects the request with a 401 problem unless someone is signed in, and
 * with a 403 problem if the account is banned or lacks every listed role.
 *
 * @example notes.use(requireAuth())
 * @example admin.use(requireAuth('admin'))
 *
 * @param {...string} roles
 */
export const requireAuth = (...roles) =>
  createMiddleware(async (c, next) => {
    const user = await loadSession(c)
    if (!user) throw problems.create('UNAUTHORIZED', { detail: 'Sign in to continue' })
    if (user.banned) throw problems.create('FORBIDDEN', { detail: 'This account is suspended' })
    if (roles.length && !hasRole(user, ...roles)) {
      throw problems.create('FORBIDDEN', { detail: `Requires role: ${roles.join(' or ')}` })
    }
    await next()
  })

/** Same as `requireAuth(...roles)`. */
export const requireRole = (/** @type {string[]} */ ...roles) => requireAuth(...roles)

/**
 * Whether the user has any of the roles. Better Auth stores several roles comma-separated.
 *
 * @param {{ role?: string | null }} user
 * @param {...string} roles
 */
export const hasRole = (user, ...roles) =>
  (user.role ?? '').split(',').some((role) => roles.includes(role.trim()))

/**
 * The signed-in user. Use in routes behind `requireAuth()`.
 *
 * @param {Context} c
 */
export function currentUser(c) {
  const { user } = c.var
  if (!user) throw problems.create('UNAUTHORIZED', { detail: 'Sign in to continue' })
  return user
}
