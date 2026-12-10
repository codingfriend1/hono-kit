import { afterEach, describe, expect, it, vi } from 'vitest'
import { Hono } from 'hono'
import { createLogger, formatPretty, logger } from '../src/logger.js'

afterEach(() => vi.restoreAllMocks())

describe('logger', () => {
  it('writes objects in json format', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    createLogger('info', { job: 'purge' }).info('done', { rows: 2 })
    expect(info).toHaveBeenCalledWith({ level: 'info', message: 'done', job: 'purge', rows: 2 })
  })

  it('writes indented text in pretty format, with no color codes', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    createLogger('info', { requestId: 'r1' }, { format: 'pretty' })
      .child({ path: '/api/auth/get-session' })
      .info('request', { status: 200 })
    expect(info.mock.calls[0][0]).toBe(
      [
        '{',
        '  "level": "info",',
        '  "message": "request",',
        '  "requestId": "r1",',
        '  "path": "/api/auth/get-session",',
        '  "status": 200',
        '}',
      ].join('\n'),
    )
  })

  it('puts a stack on the lines below', () => {
    const text = formatPretty('error', 'request failed', {
      status: 500,
      stack: 'Error: boom\n    at here',
    })
    expect(text.split('\n').slice(-2)).toEqual(['Error: boom', '    at here'])
    expect(text).not.toContain('"stack"')
  })

  it('uses pretty text in development and json elsewhere', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    for (const ENVIRONMENT of ['development', 'production']) {
      const app = new Hono()
      app.use(async (c, next) => {
        c.set(/** @type {any} */ ('config'), { ENVIRONMENT, LOG_LEVEL: 'info' })
        await next()
      })
      app.use(logger())
      app.get('/', (c) => c.text('ok'))
      await app.request('/')
    }
    expect(typeof info.mock.calls[0][0]).toBe('string')
    expect(info.mock.calls[1][0]).toMatchObject({ message: 'request', status: 200 })
  })
})
