import { OpenAPIHono } from '@hono/zod-openapi';
/**
 * Shorthand for `new OpenAPIHono({ defaultHook: validationHook })`, so validation
 * errors are Problem Details. Use it for the app and each feature router.
 */
export declare const createRouter: () => OpenAPIHono<{
    Variables: {};
}, {}, '/'>;
