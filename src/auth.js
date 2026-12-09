import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { Hono } from 'hono'
import { admin } from 'better-auth/plugins/admin'
import { captcha } from 'better-auth/plugins/captcha'
import { emailOTP } from 'better-auth/plugins/email-otp'
import { openAPI } from 'better-auth/plugins/open-api'
import { passkey } from '@better-auth/passkey'
import { createMiddleware } from 'hono/factory'
import { z } from 'zod'
import { defineConfig } from './config.js'
import { problemDetails, problems } from './errors.js'
import { sendEmail } from './email.js'

/** @typedef {import('hono').Context} Context */

/**
 * @typedef {object} PasswordlessOptions
 * @property {string} [basePath] Where auth routes are mounted. Defaults to `/auth`.
 * @property {string[]} [adminRoles] Roles allowed to use Better Auth's admin endpoints. Defaults to `['admin']`.
 * @property {string} [defaultRole] Role given to new users. Defaults to `user`.
 * @property {{ rpID?: string } | false} [passkey] Set `rpID` to your root domain to share passkeys across subdomains.
 * @property {(params: { appName: string, otp: string }) => { subject: string, text: string, html?: string }} [otpEmail]
 * @property {number} [otpExpiresIn] Seconds a code stays valid. Defaults to 300.
 * @property {import('better-auth').BetterAuthPlugin[]} [plugins] Extra Better Auth plugins.
 * @property {(c: Context) => Partial<import('better-auth').BetterAuthOptions>} [options]
 *   Any other Better Auth options, merged last. Receives the request context for env values.
 */

/** @type {NonNullable<PasswordlessOptions['otpEmail']>} */
const defaultOtpEmail = ({ appName, otp }) => ({
  subject: `Your ${appName} sign-in code`,
  text: `Your sign-in code is ${otp}\n\nIt expires in 5 minutes. If you didn't ask for it, you can ignore this email.`,
})

const readAuthConfig = defineConfig({
  BETTER_AUTH_SECRET: z.string().min(32, 'Use at least 32 random characters'),
  EMAIL_FROM: z.email(),
  TURNSTILE_SECRET_KEY: z.string().optional(),
})

/**
 * Passwordless sign-in with Better Auth: email one-time codes, passkeys, roles
 * (admin plugin), Turnstile on the code form, and database-backed rate limits.
 * Reads BETTER_AUTH_SECRET, EMAIL_FROM, and TURNSTILE_SECRET_KEY (required in production).
 *
 * @example
 * app.use(auth(passwordless()))
 * app.use(auth(passwordless({ plugins: [twoFactor()], options: (c) => ({ socialProviders: { ... } }) })))
 *
 * @param {PasswordlessOptions} [options]
 * @returns {AuthPreset}
 */
export const passwordless = (options = {}) => ({
  basePath: options.basePath ?? '/auth',
  create: (c) => betterAuth({ ...passwordlessOptions(c, options), ...options.options?.(c) }),
})

/**
 * @typedef {object} AuthPreset
 * @property {string} basePath
 * @property {(c: Context) => any} create Creates Better Auth for one request.
 */

/**
 * The Better Auth options behind `passwordless()`, for building your own preset.
 *
 * @param {Context} c
 * @param {PasswordlessOptions} [options]
 */
export function passwordlessOptions(c, options = {}) {
  const { basePath = '/auth', otpEmail = defaultOtpEmail } = options
  const app = c.var.config
  const env = readAuthConfig(c.env)
  if (app.ENVIRONMENT === 'production' && !env.TURNSTILE_SECRET_KEY) {
    throw new Error('TURNSTILE_SECRET_KEY is required in production')
  }
  /** @type {import('./middleware.js').DatabaseAdapter} */
  const adapter = c.get(/** @type {any} */ ('databaseAdapter'))
  const rpID = (options.passkey && options.passkey.rpID) || new URL(app.APP_URL).hostname

  return {
    appName: app.APP_NAME,
    baseURL: app.APP_URL,
    basePath,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: app.ALLOWED_ORIGINS,
    database: drizzleAdapter(c.var.db, { provider: adapter.provider, schema: adapter.tables }),
    rateLimit: { enabled: app.ENVIRONMENT !== 'test', storage: /** @type {const} */ ('database') },
    // Cloudflare sets the real client IP in this header.
    advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
    plugins: [
      emailOTP({
        expiresIn: options.otpExpiresIn ?? 300,
        sendVerificationOTP: ({ email, otp }) =>
          sendEmail(
            c.env,
            { to: email, ...otpEmail({ appName: app.APP_NAME, otp }) },
            { from: env.EMAIL_FROM, name: app.APP_NAME },
          ),
      }),
      admin({
        adminRoles: options.adminRoles ?? ['admin'],
        defaultRole: options.defaultRole ?? 'user',
      }),
      openAPI(),
      ...(options.passkey === false
        ? []
        : [passkey({ rpID, rpName: app.APP_NAME, origin: app.ALLOWED_ORIGINS })]),
      ...(env.TURNSTILE_SECRET_KEY
        ? [
            captcha({
              provider: 'cloudflare-turnstile',
              secretKey: env.TURNSTILE_SECRET_KEY,
              endpoints: ['/email-otp/send-verification-otp'],
            }),
          ]
        : []),
      ...(options.plugins ?? []),
    ],
  }
}

/**
 * Middleware: creates Better Auth for this request as `c.var.auth`. Use after `database()`.
 *
 * @example app.use(auth(passwordless()))
 *
 * @param {AuthPreset} preset
 */
export const auth = (preset) =>
  createMiddleware(async (c, next) => {
    c.set('auth', preset.create(c))
    await next()
  })

/**
 * Router that hands requests to Better Auth, with its errors converted to Problem Details.
 * Mount it at the preset's base path.
 *
 * @example app.route('/auth', auth.routes())
 */
auth.routes = () =>
  new Hono().on(['GET', 'POST'], '/*', async (c) => toProblem(await c.var.auth.handler(c.req.raw)))

/** @param {Response} response */
async function toProblem(response) {
  if (response.ok || !response.headers.get('content-type')?.includes('application/json')) {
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
