import { createMiddleware } from 'hono/factory'
import { problems } from './errors.js'

/**
 * Edge rate limiting with a Workers Rate Limiting binding (`ratelimits` in wrangler.jsonc).
 * Counts per signed-in user, or per IP address. Skipped when the binding is missing, as in tests.
 *
 * @param {{ binding?: string }} [options]
 */
export const rateLimit = ({ binding = 'RATE_LIMITER' } = {}) =>
  createMiddleware(
    /** @param {import('hono').Context<import('./types.js').KitEnv>} c @param {import('hono').Next} next */
    async (c, next) => {
      const limiter = /** @type {RateLimit | undefined} */ (/** @type {any} */ (c.env)[binding])
      if (limiter) {
        const key = c.var.user?.id ?? c.req.header('cf-connecting-ip') ?? 'anonymous'
        const { success } = await limiter.limit({ key })
        if (!success) {
          throw problems.create('RATE_LIMITED', { detail: 'Too many requests. Try again shortly.' })
        }
      }
      await next()
    },
  )

/** @typedef {{ limit: (options: { key: string }) => Promise<{ success: boolean }> }} RateLimit */
