import { createApp, crud, passwordless } from '../../src/index.js'
import { database, id, index, table, text, timestamps, user } from '../../src/neon.js'

export * from '../../src/neon.js'

export const note = table(
  'note',
  {
    id: id(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    title: text().notNull(),
    ...timestamps(),
  },
  (t) => [index('note_user_id_idx').on(t.userId, t.id)],
)

export const app = createApp({
  db: database(),
  auth: passwordless(),
  routes: { '/notes': crud(note, { ownedBy: 'userId' }) },
})
