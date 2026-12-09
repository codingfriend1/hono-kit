import { structuredLogger } from '@hono/structured-logger'

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 }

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
export function createLogger(level = 'info', base = {}) {
  /** @param {Exclude<LogLevel, 'silent'>} name @returns {LogFn} */
  const write = (name) => (message, fields) => {
    if (LEVELS[name] >= LEVELS[level]) console[name]({ level: name, message, ...base, ...fields })
  }
  return {
    debug: write('debug'),
    info: write('info'),
    warn: write('warn'),
    error: write('error'),
    child: (fields) => createLogger(level, { ...base, ...fields }),
  }
}

/** @param {unknown} error */
export const serializeError = (error) =>
  error instanceof Error
    ? { name: error.name, message: error.message, stack: error.stack }
    : { error }

/**
 * Middleware: sets `c.var.logger` and writes one JSON line per request, tied to the
 * request ID. 5xx errors include the stack. Use after `requestId()` and `config()`.
 *
 * @param {{ level?: LogLevel }} [options] Defaults to LOG_LEVEL from config, then `info`.
 */
export const logger = ({ level } = {}) =>
  structuredLogger({
    createLogger: (c) =>
      createLogger(level ?? c.var.config?.LOG_LEVEL ?? 'info', { requestId: c.var.requestId }),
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
