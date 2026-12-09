import { hc } from 'hono/client';
export type Client<App extends import('hono').Hono<any, any, any>> = ReturnType<typeof hc<App>>;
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
export declare const createClient: (baseUrl: string, options?: import('hono/client').ClientRequestOptions) => any;
