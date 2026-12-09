/**
 * Edge rate limiting with a Workers Rate Limiting binding (`ratelimits` in wrangler.jsonc).
 * Counts per signed-in user, or per IP address. Skipped when the binding is missing, as in tests.
 *
 * @param {{ binding?: string }} [options]
 */
export declare const rateLimit: ({ binding }?: {
    binding?: string;
}) => import("hono").MiddlewareHandler<import("./types.js").KitEnv, any, any, Response>;
export type RateLimit = {
    limit: (options: {
        key: string;
    }) => Promise<{
        success: boolean;
    }>;
};
/** @typedef {{ limit: (options: { key: string }) => Promise<{ success: boolean }> }} RateLimit */
