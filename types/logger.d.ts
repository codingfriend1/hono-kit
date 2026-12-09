declare const LEVELS: {
    debug: number;
    info: number;
    warn: number;
    error: number;
    silent: number;
};
export type LogLevel = keyof typeof LEVELS;
export type LogFn = (message: string, fields?: Record<string, unknown>) => void;
export type Logger = {
    debug: LogFn;
    info: LogFn;
    warn: LogFn;
    error: LogFn;
    child: (fields: Record<string, unknown>) => Logger;
};
/** @typedef {keyof typeof LEVELS} LogLevel */
/** @typedef {(message: string, fields?: Record<string, unknown>) => void} LogFn */
/** @typedef {{ debug: LogFn, info: LogFn, warn: LogFn, error: LogFn, child: (fields: Record<string, unknown>) => Logger }} Logger */
/**
 * A tiny JSON logger. Workers Logs indexes every field, so pass fields as an object.
 *
 * @param {LogLevel} [level]
 * @param {Record<string, unknown>} [base] Fields added to every line.
 * @returns {Logger}
 */
export declare function createLogger(level?: LogLevel, base?: Record<string, unknown>): Logger;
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
 * One log line per request, tied to its request ID. 5xx errors include the stack.
 *
 * @param {(c: import('hono').Context) => LogLevel} getLevel
 */
export declare const requestLogger: (getLevel: (c: import('hono').Context) => LogLevel) => import("hono").MiddlewareHandler<{}>;
export {};
