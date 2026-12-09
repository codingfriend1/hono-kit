import { cors as honoCors } from 'hono/cors';
/** Test hook: a database to use instead of connecting through the adapter. */
export declare const TEST_DB: unique symbol;
export type DatabaseAdapter = {
    provider: 'sqlite' | 'pg';
    /**
     * Auth tables for Better Auth
     */
    tables: Record<string, any>;
    connect: (env: Record<string, any>) => Promise<{
        db: any;
        close: () => Promise<void>;
    }>;
    ping: (db: any) => Promise<unknown>;
};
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
export declare const database: (adapter: DatabaseAdapter) => import("hono").MiddlewareHandler<any, string, {}, Response>;
/**
 * Hono's CORS middleware, allowing ALLOWED_ORIGINS from config with credentials by default.
 *
 * @param {Partial<Parameters<typeof honoCors>[0]>} [options] Any Hono CORS options.
 * @returns {import('hono').MiddlewareHandler}
 */
export declare const cors: (options?: Partial<Parameters<typeof honoCors>[0]>) => import('hono').MiddlewareHandler;
/**
 * Hono's body limit, answering with a 413 problem.
 *
 * @param {{ maxSize?: number }} [options] Bytes. Defaults to 1 MB.
 */
export declare const bodyLimit: ({ maxSize }?: {
    maxSize?: number;
}) => import("hono").MiddlewareHandler;
/**
 * Edge rate limiting with a Workers Rate Limiting binding (`ratelimits` in wrangler.jsonc).
 * Skipped when the binding is missing, as in tests.
 *
 * @param {{ binding?: string, key?: (c: import('hono').Context) => string }} [options]
 *   `key` defaults to the signed-in user, then the client IP.
 */
export declare const rateLimit: ({ binding, key }?: {
    binding?: string;
    key?: (c: import('hono').Context) => string;
}) => import("hono").MiddlewareHandler<any, string, {}, Response>;
/**
 * Router with `GET /health` (the Worker runs) and `GET /ready` (the database answers).
 *
 * @example app.route('/', health())
 */
export declare const health: () => import("@hono/zod-openapi").OpenAPIHono<{
    Variables: {};
}, {
    "/health": {
        $get: {
            output: {
                status: "ok";
            };
            outputFormat: "json";
            status: 200;
            input: {};
        };
    };
} & {
    "/ready": {
        $get: {
            output: {
                status: "ok";
            };
            outputFormat: "json";
            status: 200;
            input: {};
        } | {
            output: import("hono/utils/types").JSONValue;
            outputFormat: "json";
            status: 503;
            input: {};
        };
    };
}, "/">;
/**
 * Handler that serves an interactive API reference (Scalar).
 *
 * @example app.get('/docs', apiReference())
 *
 * @param {{ sources?: { title: string, url: string }[] }} [options]
 *   Defaults to `/openapi.json` and Better Auth's schema at `{basePath}/open-api/generate-schema`.
 * @returns {import('hono').Handler}
 */
export declare const apiReference: ({ sources }?: {
    sources?: {
        title: string;
        url: string;
    }[];
}) => import('hono').Handler;
