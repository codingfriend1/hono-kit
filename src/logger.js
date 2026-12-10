import { structuredLogger } from '@hono/structured-logger'

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 }

/** @typedef {keyof typeof LEVELS} LogLevel */
/** @typedef {'json' | 'pretty'} LogFormat */
/** @typedef {(message: string, fields?: Record<string, unknown>) => void} LogFn */
/** @typedef {{ debug: LogFn, info: LogFn, warn: LogFn, error: LogFn, child: (fields: Record<string, unknown>) => Logger }} Logger */

/**
 * The same object as the `json` format, as indented plain text for a terminal. Under
 * `wrangler dev`, objects passed to `console` show color codes as text, such as
 * `\u001b[32m`; a string doesn't. A stack goes on the lines below, so it reads as a stack.
 *
 * @param {Exclude<LogLevel, 'silent'>} level
 * @param {string} message
 * @param {Record<string, unknown>} fields
 */
export function formatPretty(level, message, fields) {
  const { stack, ...rest } = fields
  const text = JSON.stringify({ level, message, ...rest }, null, 2)
  return typeof stack === 'string' ? `${text}\n${stack}` : text
}

/**
 * A tiny logger. In `json` format (the default), each line is an object, which Workers
 * Logs indexes field by field, so pass fields as an object. In `pretty` format, each line
 * is the same object as indented text, for reading in a terminal.
 *
 * @param {LogLevel} [level]
 * @param {Record<string, unknown>} [base] Fields added to every line.
 * @param {{ format?: LogFormat }} [options]
 * @returns {Logger}
 */
export function createLogger(level = 'info', base = {}, { format = 'json' } = {}) {
  /** @param {Exclude<LogLevel, 'silent'>} name @returns {LogFn} */
  const write = (name) => (message, fields) => {
    if (LEVELS[name] < LEVELS[level]) return
    if (format === 'pretty') console[name](formatPretty(name, message, { ...base, ...fields }))
    else console[name]({ level: name, message, ...base, ...fields })
  }
  return {
    debug: write('debug'),
    info: write('info'),
    warn: write('warn'),
    error: write('error'),
    child: (fields) => createLogger(level, { ...base, ...fields }, { format }),
  }
}

/** @param {unknown} error */
export const serializeError = (error) =>
  error instanceof Error
    ? { name: error.name, message: error.message, stack: error.stack }
    : { error }

/**
 * Middleware: sets `c.var.logger` and writes one line per request, tied to the request ID.
 * 5xx errors include the stack. Use after `requestId()` and `config()`.
 *
 * Lines are JSON objects for Workers Logs, except when ENVIRONMENT is `development`, where
 * they're indented text for the terminal (`wrangler dev` would show color codes in
 * objects as text, such as `\u001b[32m`).
 *
 * @param {{ level?: LogLevel, format?: LogFormat }} [options] `level` defaults to LOG_LEVEL
 *   from config, then `info`. `format` defaults to `pretty` in development, else `json`.
 */
export const logger = ({ level, format } = {}) =>
  structuredLogger({
    createLogger: (c) =>
      createLogger(
        level ?? c.var.config?.LOG_LEVEL ?? 'info',
        { requestId: c.var.requestId },
        { format: format ?? (c.var.config?.ENVIRONMENT === 'development' ? 'pretty' : 'json') },
      ),
    onResponse: (logger, c, elapsedMs) => {
      logger.info('request', {
        method: c.req.method,
        path: c.req.path,
        status: c.res.status,
        elapsedMs,
      })
    },
    onError: (logger, error, c, elapsedMs) => {
      const status = /** @type {{ status?: number }} */ (error).status ?? 500
      const fields = { method: c.req.method, path: c.req.path, status, elapsedMs }
      if (status < 500) logger.info('request', fields)
      else logger.error('request failed', { ...fields, ...serializeError(error) })
    },
  })
