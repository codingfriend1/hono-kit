import { TEST_DB } from './app.js';
export type TestOptions = {
    /**
     * From `testDatabase()` in `/d1/test` or `/neon/test`.
     */
    db: any;
    /**
     * Extra or overriding env values.
     */
    env?: Record<string, unknown>;
};
/**
 * @typedef {object} TestOptions
 * @property {any} db From `testDatabase()` in `/d1/test` or `/neon/test`.
 * @property {Record<string, unknown>} [env] Extra or overriding env values.
 */
/**
 * Wraps an app for tests: an in-memory database, test settings, captured emails,
 * and a `signIn()` helper that returns a session cookie.
 *
 * @template {import('hono').Hono<any, any, any>} App
 * @param {App} app
 * @param {TestOptions} options
 */
export declare function testApp<App extends import('hono').Hono<any, any, any>>(app: App, { db, env: overrides }: TestOptions): {
    app: App;
    db: any;
    env: {
        APP_NAME: string;
        APP_URL: string;
        ALLOWED_ORIGINS: string;
        EMAIL_FROM: string;
        ENVIRONMENT: string;
        LOG_LEVEL: string;
        DOCS_ENABLED: string;
        BETTER_AUTH_SECRET: string;
        EMAIL: {
            send: (/** @type {any} */ email: any) => Promise<undefined>;
        };
        [TEST_DB]: any;
    };
    emails: {
        to: string;
        subject: string;
        text: string;
    }[];
    request: (path: string, init?: RequestInit) => Promise<Response> | Response;
    fetch: (input: string | URL | Request, init?: RequestInit) => Promise<Response> | Response;
    signIn: (email?: string, { role }?: {
        role?: string;
    }) => Promise<string>;
};
