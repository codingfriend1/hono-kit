import { OpenAPIHono } from '@hono/zod-openapi'
import { validationHook } from './errors.js'

/**
 * A router whose validation errors are Problem Details and whose context
 * has `db`, `user`, `session`, `config`, and `logger`. Use one per feature.
 */
export const createRouter = () =>
  /** @type {OpenAPIHono<import('./types.js').KitEnv, {}, '/'>} */ (
    new OpenAPIHono({ defaultHook: validationHook })
  )
