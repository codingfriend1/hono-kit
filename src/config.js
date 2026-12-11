import { z } from 'zod'

/**
 * Comma-separated list, such as `a.com,b.com`. Pass a schema to check each item.
 *
 * @example list(z.email())
 *
 * @param {z.ZodType<string>} [item]
 */
export const list = (item = z.string()) =>
  z
    .string()
    .transform((value) =>
      value
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean),
    )
    .pipe(z.array(item))

/** `"true"` or `"false"`, as Wrangler vars are strings. */
export const flag = () => z.enum(['true', 'false']).transform((value) => value === 'true')

/** Settings every app has. */
export const baseConfig = {
  APP_NAME: z.string().min(1),
  APP_URL: z.url(),
  ALLOWED_ORIGINS: list(),
  ENVIRONMENT: z.enum(['development', 'test', 'production']).default('production'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'silent']).default('info'),
}

/** @typedef {z.infer<z.ZodObject<typeof baseConfig>>} BaseConfig */

/**
 * Builds a config reader from Zod fields. Values are read from the Worker env,
 * validated once per env object, and cached. Invalid settings throw one readable error.
 *
 * @template {z.ZodRawShape} Shape
 * @param {Shape} shape
 * @returns {(env: object) => z.infer<z.ZodObject<Shape>>}
 */
export function defineConfig(shape) {
  // Loose: other env values and bindings pass through unvalidated.
  const schema = z.looseObject(shape)
  /** @type {WeakMap<object, any>} */
  const cache = new WeakMap()
  return (env) => {
    if (!cache.has(env)) {
      const result = schema.safeParse(env)
      if (!result.success)
        throw new Error(`Invalid configuration:\n${z.prettifyError(result.error)}`)
      cache.set(env, result.data)
    }
    return cache.get(env)
  }
}

/**
 * Middleware: validates the env once and sets `c.var.config`.
 * Always checks APP_NAME, APP_URL, ALLOWED_ORIGINS, ENVIRONMENT, and LOG_LEVEL.
 *
 * @example app.use(config({ STRIPE_KEY: z.string() }))
 *
 * @param {z.ZodRawShape} [shape] Extra settings to validate.
 * @returns {import('hono').MiddlewareHandler}
 */
export function config(shape = {}) {
  const read = defineConfig({ ...baseConfig, ...shape })
  return async (c, next) => {
    c.set('config', /** @type {any} */ (read(c.env)))
    await next()
  }
}
