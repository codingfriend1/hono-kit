import { crud } from '../../../src/index.js'
import { note } from './note.table.js'

export const notesRoutes = crud(note, {
  ownedBy: 'userId',
  fields: {
    title: (s) => s.trim().min(1).max(200),
    body: (s) => s.max(10_000),
  },
})
