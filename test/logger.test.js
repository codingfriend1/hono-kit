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

  it('writes one plain line in pretty format', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {})
    createLogger('info', { requestId: 'r1' }, { format: 'pretty' })
      .child({ job: 'purge' })
      .info('purged expired data', { sessions: 3, note: 'two words' })
    expect(info.mock.calls[0][0]).toMatch(
      /^\d\d:\d\d:\d\d INFO {2}purged expired data job=purge sessions=3 note="two words"$/,
    )
  })

  it('formats request lines like an access log', () => {
    const line = formatPretty('info', 'request', {
      requestId: 'abc',
      method: 'GET',
      path: '/api/auth/get-session',
      status: 200,
      elapsedMs: 16,
    })
    expect(line).toMatch(/^\d\d:\d\d:\d\d INFO {2}GET \/api\/auth\/get-session 200 16ms$/)
  })

  it('puts a stack on the lines below', () => {
    const line = formatPretty('error', 'request failed', {
      method: 'POST',
      path: '/notes',
      status: 500,
      elapsedMs: 3,
      name: 'Error',
      message: 'boom',
      stack: 'Error: boom\n    at here',
    })
    expect(line.split('\n')).toEqual([
      expect.stringMatching(/ERROR request failed POST \/notes 500 3ms name=Error message=boom$/),
      'Error: boom',
      '    at here',
    ])
  })

  it('uses pretty lines in development and json elsewhere', async () => {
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
