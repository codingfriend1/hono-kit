import { OpenAPIHono } from '@hono/zod-openapi';
/**
 * A router whose validation errors are Problem Details and whose context
 * has `db`, `user`, `session`, `config`, and `logger`. Use one per feature.
 */
export declare const createRouter: () => OpenAPIHono<import('./types.js').KitEnv, {}, '/'>;
