import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { admin } from 'better-auth/plugins/admin'
import { captcha } from 'better-auth/plugins/captcha'
import { emailOTP } from 'better-auth/plugins/email-otp'
import { openAPI } from 'better-auth/plugins/open-api'
import { passkey } from '@better-auth/passkey'
import { createMiddleware } from 'hono/factory'
import { z } from 'zod'
import { problemDetails, problems } from './errors.js'
import { sendEmail } from './email.js'

/**
 * @typedef {object} PasswordlessOptions
 * @property {string} [basePath] Where auth routes live. Defaults to `/auth`.
 * @property {string[]} [adminRoles] Roles allowed to use Better Auth's admin endpoints. Defaults to `['admin']`.
 * @property {string} [defaultRole] Role given to new users. Defaults to `user`.
 * @property {{ rpID?: string } | false} [passkey] Passkey settings. Set `rpID` to your root domain to share passkeys across subdomains.
 * @property {(params: { appName: string, otp: string }) => { subject: string, text: string, html?: string }} [otpEmail]
 * @property {number} [otpExpiresIn] Seconds a code stays valid. Defaults to 300.
 * @property {any[]} [plugins] Extra Better Auth plugins.
 * @property {Record<string, any>} [options] Extra Better Auth options, merged last.
 */

/** @type {NonNullable<PasswordlessOptions['otpEmail']>} */
const defaultOtpEmail = ({ appName, otp }) => ({
  subject: `Your ${appName} sign-in code`,
  text: `Your sign-in code is ${otp}\n\nIt expires in 5 minutes. If you didn't ask for it, you can ignore this email.`,
})

/**
 * Passwordless auth with Better Auth: email one-time codes, passkeys, roles,
 * Turnstile on the code form, and database-backed rate limits.
 *
 * @param {PasswordlessOptions} [options]
 */
export function passwordless(options = {}) {
  const {
    basePath = '/auth',
    adminRoles = ['admin'],
    defaultRole = 'user',
    otpEmail = defaultOtpEmail,
    otpExpiresIn = 300,
  } = options

  return {
    basePath,
    /** Settings this preset reads from the env. */
    config: {
      BETTER_AUTH_SECRET: z.string().min(32, 'Use at least 32 random characters'),
      EMAIL_FROM: z.email(),
      TURNSTILE_SECRET_KEY: z.string().optional(),
    },

    /**
     * @param {{ db: any, env: Record<string, any>, config: any, adapter: import('./d1.js').DatabaseAdapter }} deps
     */
    create({ db, env, config, adapter }) {
      if (config.ENVIRONMENT === 'production' && !config.TURNSTILE_SECRET_KEY) {
        throw new Error('TURNSTILE_SECRET_KEY is required in production')
      }
      const { hostname } = new URL(config.APP_URL)
      const rpID = (options.passkey && options.passkey.rpID) || hostname
      return betterAuth({
        appName: config.APP_NAME,
        baseURL: config.APP_URL,
        basePath,
        secret: config.BETTER_AUTH_SECRET,
        trustedOrigins: config.ALLOWED_ORIGINS,
        database: drizzleAdapter(db, { provider: adapter.provider, schema: adapter.tables }),
        rateLimit: { enabled: config.ENVIRONMENT !== 'test', storage: 'database' },
        // Cloudflare sets the real client IP in this header.
        advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
        plugins: [
          emailOTP({
            expiresIn: otpExpiresIn,
            sendVerificationOTP: ({ email, otp }) =>
              sendEmail(
                env,
                { to: email, ...otpEmail({ appName: config.APP_NAME, otp }) },
                { from: config.EMAIL_FROM, name: config.APP_NAME },
              ),
          }),
          admin({ adminRoles, defaultRole }),
          openAPI(),
          ...(options.passkey === false
            ? []
            : [passkey({ rpID, rpName: config.APP_NAME, origin: config.ALLOWED_ORIGINS })]),
          ...(config.TURNSTILE_SECRET_KEY
            ? [
                captcha({
                  provider: 'cloudflare-turnstile',
                  secretKey: config.TURNSTILE_SECRET_KEY,
                  endpoints: ['/email-otp/send-verification-otp'],
                }),
              ]
            : []),
          ...(options.plugins ?? []),
        ],
        ...options.options,
      })
    },
  }
}

/** @typedef {ReturnType<typeof passwordless>} AuthPreset */
/** @typedef {import('hono').Context<import('./types.js').KitEnv>} KitContext */

/**
 * The Better Auth instance for this request, created on first use.
 *
 * @param {KitContext} c
 * @returns {ReturnType<AuthPreset['create']>}
 */
export function getAuth(c) {
  const auth = /** @type {any} */ (c.get(/** @type {any} */ ('auth')))
  if (typeof auth === 'function') {
    const instance = auth()
    c.set(/** @type {any} */ ('auth'), instance)
    return instance
  }
  if (!auth) throw new Error('Auth is not configured. Pass `auth` to createApp().')
  return auth
}

/**
 * Loads the session into `c.var.user` and `c.var.session`, or null when signed out.
 *
 * @param {KitContext} c
 */
async function loadSession(c) {
  if (c.var.user === undefined) {
    const result = await getAuth(c).api.getSession({ headers: c.req.raw.headers })
    c.set('user', /** @type {any} */ (result?.user ?? null))
    c.set('session', /** @type {any} */ (result?.session ?? null))
  }
  return c.var.user
}

/** Loads the session if there is one. Routes can check `c.var.user`. */
export const optionalAuth = () =>
  createMiddleware(
    /** @param {KitContext} c @param {import('hono').Next} next */
    async (c, next) => {
      await loadSession(c)
      await next()
    },
  )

/**
 * Rejects the request with a 401 problem unless someone is signed in.
 * With roles, also rejects with a 403 problem unless the user has one of them.
 *
 * @param {...string} roles
 */
export const requireAuth = (...roles) =>
  createMiddleware(
    /** @param {KitContext} c @param {import('hono').Next} next */
    async (c, next) => {
      const user = await loadSession(c)
      if (!user) throw problems.create('UNAUTHORIZED', { detail: 'Sign in to continue' })
      if (user.banned) throw problems.create('FORBIDDEN', { detail: 'This account is suspended' })
      if (roles.length && !hasRole(user, ...roles)) {
        throw problems.create('FORBIDDEN', { detail: `Requires role: ${roles.join(' or ')}` })
      }
      await next()
    },
  )

/** Shorthand for `requireAuth(...roles)`. */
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
 * @param {KitContext} c
 */
export function currentUser(c) {
  const { user } = c.var
  if (!user) throw problems.create('UNAUTHORIZED', { detail: 'Sign in to continue' })
  return user
}

/**
 * Passes a request to Better Auth and converts its error bodies to Problem Details.
 *
 * @param {KitContext} c
 */
export async function handleAuthRequest(c) {
  const response = await getAuth(c).handler(c.req.raw)
  if (response.ok || !response.headers.get('content-type')?.includes('application/json')) {
    return response
  }
  /** @type {{ code?: string, message?: string }} */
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
