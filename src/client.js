import { hc } from 'hono/client'

/**
 * Typed client for an app's routes. Annotate the variable with `Client<AppType>`,
 * where `AppType` is `typeof app` from your project's `src/index.js`.
 *
 * @typedef {ReturnType<typeof hc<App>>} Client
 * @template {import('hono').Hono<any, any, any>} App
 */

/**
 * Creates an API client. See `Client` for typing it.
 *
 * @param {string} baseUrl
 * @param {import('hono/client').ClientRequestOptions} [options]
 * @returns {any}
 */
export const createClient = (baseUrl, options) => hc(baseUrl, options)
