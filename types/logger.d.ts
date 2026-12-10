declare const LEVELS: {
    debug: number;
    info: number;
    warn: number;
    error: number;
    silent: number;
};
export type LogLevel = keyof typeof LEVELS;
export type LogFormat = 'json' | 'pretty';
export type LogFn = (message: string, fields?: Record<string, unknown>) => void;
export type Logger = {
    debug: LogFn;
    info: LogFn;
    warn: LogFn;
    error: LogFn;
    child: (fields: Record<string, unknown>) => Logger;
};
/**
 * One readable line for a terminal, such as
 * `23:10:23 INFO  GET /api/auth/get-session 200 16ms`, then `key=value` for other fields.
 * A stack goes on the lines below.
 *
 * @param {Exclude<LogLevel, 'silent'>} level
 * @param {string} message
 * @param {Record<string, unknown>} fields
 */
export declare function formatPretty(level: Exclude<LogLevel, 'silent'>, message: string, fields: Record<string, unknown>): string;
/**
 * A tiny logger. In `json` format (the default), each line is an object, which Workers
 * Logs indexes field by field, so pass fields as an object. In `pretty` format, each line
 * is plain text for reading in a terminal.
 *
 * @param {LogLevel} [level]
 * @param {Record<string, unknown>} [base] Fields added to every line.
 * @param {{ format?: LogFormat }} [options]
 * @returns {Logger}
 */
export declare function createLogger(level?: LogLevel, base?: Record<string, unknown>, { format }?: {
    format?: LogFormat;
}): Logger;
/** @param {unknown} error */
export declare const serializeError: (error: unknown) => {
    name: string;
    message: string;
    stack: string | undefined;
    error?: undefined;
} | {
    name?: undefined;
    message?: undefined;
    stack?: undefined;
    error: unknown;
};
/**
 * Middleware: sets `c.var.logger` and writes one line per request, tied to the request ID.
 * 5xx errors include the stack. Use after `requestId()` and `config()`.
 *
 * Lines are JSON objects for Workers Logs, except when ENVIRONMENT is `development`, where
 * they're plain text for the terminal (`wrangler dev` would print objects across several
 * lines, with color codes).
 *
 * @param {{ level?: LogLevel, format?: LogFormat }} [options] `level` defaults to LOG_LEVEL
 *   from config, then `info`. `format` defaults to `pretty` in development, else `json`.
 */
export declare const logger: ({ level, format }?: {
    level?: LogLevel;
    format?: LogFormat;
}) => import("hono").MiddlewareHandler<{}>;
export {};
