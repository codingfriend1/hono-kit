import { TEST_DB } from './middleware.js'

/**
 * @typedef {object} TestOptions
 * @property {any} db From `testDatabase()` in `/d1/test` or `/neon/test`.
 * @property {Record<string, unknown>} [env] Extra or overriding env values.
 * @property {string} [authPath] Where Better Auth is mounted. Defaults to `/api/auth`.
 */

/**
 * Wraps an app for tests: an in-memory database, test settings, captured emails,
 * and a `signIn()` helper that returns a session cookie.
 *
 * @template {import('hono').Hono<any, any, any>} App
 * @param {App} app
 * @param {TestOptions} options
 */
export function testApp(app, { db, env: overrides = {}, authPath = '/api/auth' }) {
  /** @type {{ to: string, subject: string, text: string }[]} */
  const emails = []
  const env = {
    APP_NAME: 'Test App',
    APP_URL: 'http://localhost',
    ALLOWED_ORIGINS: 'http://localhost',
    EMAIL_FROM: 'test@example.com',
    ENVIRONMENT: 'test',
    LOG_LEVEL: 'silent',
    BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters-long',
    EMAIL: { send: async (/** @type {any} */ email) => void emails.push(email) },
    [TEST_DB]: db,
    ...overrides,
  }

  /**
   * Sends a request to the app, with an Origin header like a browser.
   *
   * @param {string} path
   * @param {RequestInit} [init]
   */
  const request = (path, init) =>
    app.request(path, { ...init, headers: { origin: 'http://localhost', ...init?.headers } }, env)

  /**
   * `fetch` for `hc` clients: `createClient(url, { fetch: test.fetch })`.
   *
   * @param {string | URL | Request} input
   * @param {RequestInit} [init]
   */
  const fetch = (input, init) => app.request(input, init, env)

  /**
   * Signs in with an email code. Optionally sets the user's role first.
   *
   * @param {string} [email]
   * @param {{ role?: string }} [options]
   * @returns {Promise<string>} The session cookie.
   */
  async function signIn(email = 'user@example.com', { role } = {}) {
    const json = { 'content-type': 'application/json' }
    await request(`${authPath}/email-otp/send-verification-otp`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ email, type: 'sign-in' }),
    })
    const otp = emails.at(-1)?.text.match(/\d{6}/)?.[0]
    const response = await request(`${authPath}/sign-in/email-otp`, {
      method: 'POST',
      headers: json,
      body: JSON.stringify({ email, otp }),
    })
    const cookie = response.headers.get('set-cookie')?.split(';')[0]
    if (!cookie) throw new Error(`Sign-in failed: ${response.status} ${await response.text()}`)
    if (role) {
      const { sql } = await import('drizzle-orm')
      const statement = sql`update "user" set role = ${role} where email = ${email}`
      await (db.run ? db.run(statement) : db.execute(statement))
    }
    return cookie
  }

  return { app, db, env, emails, request, fetch, signIn }
}
