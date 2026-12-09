import { describe, expect, it } from 'vitest'
import { setup } from './setup.js'

describe('app', () => {
  it('serves health checks', async () => {
    const { request } = await setup()
    expect(await (await request('/health')).json()).toEqual({ status: 'ok' })
    expect((await request('/ready')).status).toBe(200)
  })

  it('returns unknown routes as a 404 problem', async () => {
    const { request } = await setup()
    const response = await request('/nope')
    expect(response.status).toBe(404)
    expect(response.headers.get('content-type')).toContain('application/problem+json')
    expect(await response.json()).toMatchObject({
      type: '/problems/not-found',
      code: 'not-found',
      instance: '/nope',
    })
  })

  it('returns auth errors as problems', async () => {
    const { request } = await setup()
    const response = await request('/api/auth/sign-in/email-otp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'user@example.com', otp: '000000' }),
    })
    expect(response.headers.get('content-type')).toContain('application/problem+json')
    expect(await response.json()).toMatchObject({
      status: response.status,
      code: expect.any(String),
    })
  })

  it('signs in with a magic link', async () => {
    const { request, emails } = await setup()
    await request('/api/auth/sign-in/magic-link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'link@example.com', callbackURL: 'http://localhost/home' }),
    })
    const link = emails.at(-1)?.text.match(/https?:\/\/\S+/)?.[0]
    expect(link).toContain('/api/auth/magic-link/verify')
    const response = await request(
      new URL(/** @type {string} */ (link)).pathname + new URL(/** @type {string} */ (link)).search,
    )
    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('http://localhost/home')
    const cookie = response.headers.get('set-cookie')?.split(';')[0] ?? ''
    const me = await request('/notes', { headers: { cookie } })
    expect(me.status).toBe(200)
  })

  it('rejects large bodies with a 413 problem', async () => {
    const { request, signIn } = await setup()
    const cookie = await signIn()
    const response = await request('/notes', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'big', body: 'x'.repeat(1024 * 1024) }),
    })
    expect(response.status).toBe(413)
    expect(await response.json()).toMatchObject({ code: 'payload-too-large' })
  })

  it('serves OpenAPI docs for every route', async () => {
    const { request } = await setup()
    const spec = /** @type {any} */ (await (await request('/openapi.json')).json())
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining(['/health', '/ready', '/notes', '/notes/{id}', '/admin/stats']),
    )
    const docs = await request('/docs')
    expect(await docs.text()).toContain('/api/auth/open-api/generate-schema')
  })

  it('fails clearly when a setting is missing', async () => {
    const { app, db } = await setup()
    const { testApp } = await import('../src/test.js')
    const { request } = testApp(app, { db, env: { APP_URL: undefined } })
    const response = await request('/health')
    expect(response.status).toBe(500)
    expect(await response.json()).toMatchObject({ detail: 'An unexpected error occurred' })
  })
})

describe('roles', () => {
  it('rejects signed-out users with 401', async () => {
    const { request } = await setup()
    expect((await request('/admin/stats')).status).toBe(401)
  })

  it('rejects users without the role with 403', async () => {
    const { request, signIn } = await setup()
    const cookie = await signIn('user@example.com')
    const response = await request('/admin/stats', { headers: { cookie } })
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ code: 'forbidden' })
  })

  it('allows users with the role', async () => {
    const { request, signIn } = await setup()
    const cookie = await signIn('admin@example.com', { role: 'admin' })
    const response = await request('/admin/stats', { headers: { cookie } })
    expect(await response.json()).toEqual({ ok: true })
  })
})
