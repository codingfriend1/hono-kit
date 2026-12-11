import { crud, problems } from '../../../src/index.js'
import { note } from './note.table.js'

export const notesRoutes = crud(note, {
  ownedBy: 'userId',
  fields: {
    title: (s) => s.trim().min(1).max(200),
    body: (s) => s.max(10_000),
  },
})

/** Notes behind an extra check that always refuses, to test `middleware`. */
export const lockedNotesRoutes = crud(note, {
  ownedBy: 'userId',
  only: ['list'],
  middleware: async () => {
    throw problems.create('FORBIDDEN', { detail: 'Locked' })
  },
})
