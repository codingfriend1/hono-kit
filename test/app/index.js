import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'
import {
  config,
  logger,
  cors,
  bodyLimit,
  database,
  auth,
  rateLimit,
  health,
  apiReference,
  onError,
  notFound,
  createRouter,
} from '../../src/index.js'
import { createAuth } from '../auth.js'
import { d1 } from './db.js'
import { adminRoutes } from './admin/admin.routes.js'
import { lockedNotesRoutes, notesRoutes } from './notes/notes.routes.js'

const app = createRouter()

app.use(requestId())
app.use(config())
app.use(logger())
app.use(secureHeaders())
app.use(cors())
app.use(bodyLimit())
app.use(database(d1()))
app.use(auth(createAuth))
app.use('/notes/*', rateLimit())

const routes = app
  .route('/', health())
  .route('/api/auth', auth.routes())
  .route('/notes', notesRoutes)
  .route('/locked-notes', lockedNotesRoutes)
  .route('/admin', adminRoutes)

app.doc31('/openapi.json', { openapi: '3.1.0', info: { title: 'Test API', version: '1.0.0' } })
app.get('/docs', apiReference())

app.onError(onError())
app.notFound(notFound())

export { app, routes }

/** @typedef {typeof routes} AppType */
