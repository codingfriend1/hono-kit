import { describe, expect, it } from 'vitest'
import { testDatabase } from '../src/neon-test.js'
import { testApp } from '../src/test.js'
import { app } from './pg/app.js'

describe('Postgres (PGlite)', () => {
  it('signs in, assigns roles, and runs CRUD with pagination', async () => {
    const db = await testDatabase({ migrationsFolder: 'test/pg/drizzle' })
    const { request, signIn } = testApp(app, { db })
    const cookie = await signIn('pg@example.com', { role: 'admin' })
    const headers = { cookie, 'content-type': 'application/json' }

    for (const title of ['a', 'b']) {
      const created = await request('/notes', {
        method: 'POST',
        headers,
        body: JSON.stringify({ title }),
      })
      expect(created.status).toBe(201)
    }
    const page = /** @type {any} */ (await (await request('/notes?limit=1', { headers })).json())
    expect(page.items.map((/** @type {any} */ n) => n.title)).toEqual(['b'])
    expect(page.nextCursor).toBeTruthy()
    expect((await request('/ready')).status).toBe(200)
  })
})
