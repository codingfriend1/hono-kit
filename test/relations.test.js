import { describe, expect, it } from 'vitest'
import { defineRelations } from 'drizzle-orm'
import { testDatabase } from '../src/d1-test.js'
import { user } from '../src/d1.js'
import { note } from './app/notes/note.table.js'

const relations = defineRelations({ user, note }, (r) => ({
  user: { notes: r.many.note() },
  note: { author: r.one.user({ from: r.note.userId, to: r.user.id }) },
}))

describe('relations', () => {
  it('turns on relational queries', async () => {
    const db = await testDatabase({ migrationsFolder: 'test/app/drizzle', relations })
    const [ada] = await db.insert(user).values({ email: 'ada@example.com' }).returning()
    await db.insert(note).values({ userId: ada.id, title: 'Hello' })
    const found = await db.query.note.findMany({
      where: { title: { like: 'Hel%' } },
      with: { author: { columns: { email: true } } },
    })
    expect(found).toMatchObject([{ title: 'Hello', author: { email: 'ada@example.com' } }])
  })
})
