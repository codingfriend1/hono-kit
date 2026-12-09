import { requestId } from 'hono/request-id'
import { auth, config, createRouter, crud, database, health, onError } from '../../src/index.js'
import { createAuth } from '../auth.js'
import { neon, id, index, table, text, timestamps, user } from '../../src/neon.js'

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

export const app = createRouter()
app.use(requestId(), config(), database(neon()), auth(createAuth))
app.route('/api/auth', auth.routes())
app.route('/notes', crud(note, { ownedBy: 'userId' }))
app.route('/', health())
app.onError(onError())
