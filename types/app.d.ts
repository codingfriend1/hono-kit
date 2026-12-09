/** Test hook: a database to use instead of connecting through the adapter. */
export declare const TEST_DB: unique symbol;
export type AppOptions<R extends import('./types.js').Routes> = {
    /**
     * From `database()` in `/d1` or `/neon`.
     */
    db: import('./d1.js').DatabaseAdapter;
    /**
     * Feature routers by path, such as `{ '/notes': notesRoutes }`.
     */
    routes: R;
    /**
     * From `passwordless()`.
     */
    auth?: import('./auth.js').AuthPreset;
    /**
     * Extra settings to validate, such as `{ STRIPE_KEY: z.string() }`.
     */
    config?: import('zod').ZodRawShape;
    /**
     * Edge rate limiting. Defaults to the `RATE_LIMITER` binding on every route.
     */
    rateLimit?: {
        binding?: string;
        paths?: string[];
    } | false;
    /**
     * Largest request body in bytes. Defaults to 1 MB.
     */
    maxBodySize?: number;
    /**
     * OpenAPI document info.
     */
    docs?: {
        title?: string;
        version?: string;
    };
};
/**
 * Assembles an API: request IDs, logging, security headers, CORS, body limits,
 * Problem Details errors, health checks, database, auth, rate limits, and docs,
 * then mounts your feature routers.
 *
 * @template {import('./types.js').Routes} R
 * @param {AppOptions<R>} options
 * @returns {import('@hono/zod-openapi').OpenAPIHono<import('./types.js').KitEnv, import('./types.js').MountedSchema<R> | import('./app.types.js').HealthSchema, '/'>}
 */
export declare function createApp<R extends import('./types.js').Routes>(options: AppOptions<R>): import('@hono/zod-openapi').OpenAPIHono<import('./types.js').KitEnv, import('./types.js').MountedSchema<R> | import('./app.types.js').HealthSchema, '/'>;
