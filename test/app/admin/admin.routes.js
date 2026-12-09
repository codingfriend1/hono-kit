import { createRoute, z } from '@hono/zod-openapi'
import { createRouter, requireRole } from '../../../src/index.js'

/** A hand-written route: admins only. */
export const adminRoutes = createRouter().openapi(
  createRoute({
    method: 'get',
    path: '/stats',
    middleware: [requireRole('admin')],
    responses: {
      200: {
        description: 'Stats',
        content: { 'application/json': { schema: z.object({ ok: z.boolean() }) } },
      },
    },
  }),
  (c) => c.json({ ok: true }, 200),
)
