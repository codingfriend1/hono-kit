import assert from 'node:assert/strict'
import { describe, expect, it } from 'vitest'
import { createClient } from '../src/client.js'
import { setup } from './setup.js'

/** A typed `hc` client, used the same way a frontend would. */
async function signedIn(email = 'user@example.com') {
  const test = await setup()
  const cookie = await test.signIn(email)
  /** @type {import('../src/client.js').Client<import('./app/index.js').AppType>} */
  const api = createClient('http://localhost', {
    headers: { cookie, origin: 'http://localhost' },
    fetch: test.fetch,
  })
  return { ...test, api, cookie }
}

describe('crud', () => {
  it('runs extra middleware after the sign-in check', async () => {
    const { request, cookie } = await signedIn()
    expect((await request('/locked-notes')).status).toBe(401)
    const response = await request('/locked-notes', { headers: { cookie } })
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ detail: 'Locked' })
  })

  it('requires sign-in', async () => {
    const { request } = await setup()
    const response = await request('/notes')
    expect(response.status).toBe(401)
    expect(await response.json()).toMatchObject({ code: 'unauthorized' })
  })

  it('creates, reads, updates, and deletes', async () => {
    const { api } = await signedIn()

    const created = await api.notes.$post({ json: { title: ' First ', body: 'Hello' } })
    assert(created.status === 201)
    const note = await created.json()
    expect(note).toMatchObject({ title: 'First', body: 'Hello' })
    expect(note.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/)

    const fetched = await api.notes[':id'].$get({ param: { id: note.id } })
    assert(fetched.status === 200)
    expect(await fetched.json()).toEqual(note)

    const updated = await api.notes[':id'].$patch({
      param: { id: note.id },
      json: { title: 'Renamed' },
    })
    assert(updated.status === 200)
    expect(await updated.json()).toMatchObject({ title: 'Renamed', body: 'Hello' })

    const deleted = await api.notes[':id'].$delete({ param: { id: note.id } })
    expect(deleted.status).toBe(204)
    expect((await api.notes[':id'].$get({ param: { id: note.id } })).status).toBe(404)
  })

  it('pages newest first with a cursor', async () => {
    const { api } = await signedIn()
    for (const title of ['a', 'b', 'c']) await api.notes.$post({ json: { title } })

    const page1 = await api.notes.$get({ query: { limit: '2' } })
    assert(page1.status === 200)
    const first = await page1.json()
    expect(first.items.map((n) => n.title)).toEqual(['c', 'b'])
    assert(first.nextCursor)

    const page2 = await api.notes.$get({ query: { limit: '2', cursor: first.nextCursor } })
    assert(page2.status === 200)
    const second = await page2.json()
    expect(second.items.map((n) => n.title)).toEqual(['a'])
    expect(second.nextCursor).toBeNull()
  })

  it("hides other users' rows", async () => {
    const { api, signIn, request } = await signedIn()
    const created = await api.notes.$post({ json: { title: 'Private' } })
    assert(created.status === 201)
    const note = await created.json()

    const other = await signIn('other@example.com')
    expect((await request(`/notes/${note.id}`, { headers: { cookie: other } })).status).toBe(404)
    const list = /** @type {any} */ (
      await (await request('/notes', { headers: { cookie: other } })).json()
    )
    expect(list.items).toEqual([])
  })

  it('ignores read-only fields and validates input', async () => {
    const { api, request, cookie } = await signedIn()
    const response = await request('/notes', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Mine', userId: 'someone-else', id: 'chosen' }),
    })
    const note = /** @type {any} */ (await response.json())
    expect(note.id).not.toBe('chosen')
    expect(note.userId).not.toBe('someone-else')

    const invalid = await api.notes.$post({ json: { title: '' } })
    expect(invalid.status).toBe(422)
    expect(await invalid.json()).toMatchObject({
      errors: [expect.objectContaining({ field: 'title' })],
    })

    const empty = await api.notes[':id'].$patch({ param: { id: note.id }, json: {} })
    expect(empty.status).toBe(422)
  })
})
