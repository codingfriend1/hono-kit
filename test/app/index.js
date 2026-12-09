import { createApp, passwordless } from '../../src/index.js'
import { database } from './db.js'
import { adminRoutes } from './admin/admin.routes.js'
import { notesRoutes } from './notes/notes.routes.js'

export const app = createApp({
  db: database(),
  auth: passwordless(),
  routes: { '/notes': notesRoutes, '/admin': adminRoutes },
})

/** @typedef {typeof app} AppType */
