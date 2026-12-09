import { OpenAPIHono } from '@hono/zod-openapi'
import { validationHook } from './errors.js'

/**
 * Shorthand for `new OpenAPIHono({ defaultHook: validationHook })`, so validation
 * errors are Problem Details. Use it for the app and each feature router.
 */
export const createRouter = () =>
  /** @type {OpenAPIHono<{ Variables: {} }, {}, '/'>} */ (
    new OpenAPIHono({ defaultHook: validationHook })
  )
