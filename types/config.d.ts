import { z } from 'zod';
/**
 * Comma-separated list, such as `a.com,b.com`. Pass a schema to check each item.
 *
 * @example list(z.email())
 *
 * @param {z.ZodType<string>} [item]
 */
export declare const list: (item?: z.ZodType<string>) => z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string[], string>>, z.ZodArray<z.ZodType<string, any, z.core.$ZodTypeInternals<string, any>>>>;
/** `"true"` or `"false"`, as Wrangler vars are strings. */
export declare const flag: () => z.ZodPipe<z.ZodEnum<{
    false: "false";
    true: "true";
}>, z.ZodTransform<boolean, "false" | "true">>;
/** Settings every app has. */
export declare const baseConfig: {
    APP_NAME: z.ZodString;
    APP_URL: z.ZodURL;
    ALLOWED_ORIGINS: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string[], string>>, z.ZodArray<z.ZodType<string, any, z.core.$ZodTypeInternals<string, any>>>>;
    ENVIRONMENT: z.ZodDefault<z.ZodEnum<{
        development: "development";
        production: "production";
        test: "test";
    }>>;
    LOG_LEVEL: z.ZodDefault<z.ZodEnum<{
        debug: "debug";
        error: "error";
        info: "info";
        silent: "silent";
        warn: "warn";
    }>>;
};
export type BaseConfig = z.infer<z.ZodObject<typeof baseConfig>>;
/** @typedef {z.infer<z.ZodObject<typeof baseConfig>>} BaseConfig */
/**
 * Builds a config reader from Zod fields. Values are read from the Worker env,
 * validated once per env object, and cached. Invalid settings throw one readable error.
 *
 * @template {z.ZodRawShape} Shape
 * @param {Shape} shape
 * @returns {(env: object) => z.infer<z.ZodObject<Shape>>}
 */
export declare function defineConfig<Shape extends z.ZodRawShape>(shape: Shape): (env: object) => z.infer<z.ZodObject<Shape>>;
/**
 * Middleware: validates the env once and sets `c.var.config`.
 * Always checks APP_NAME, APP_URL, ALLOWED_ORIGINS, ENVIRONMENT, and LOG_LEVEL.
 *
 * @example app.use(config({ STRIPE_KEY: z.string() }))
 *
 * @param {z.ZodRawShape} [shape] Extra settings to validate.
 * @returns {import('hono').MiddlewareHandler}
 */
export declare function config(shape?: z.ZodRawShape): import('hono').MiddlewareHandler;
