# hono-kit

Production-ready parts for [Hono](https://hono.dev) APIs on Cloudflare Workers. Every part is ordinary Hono middleware, a router, or a handler, so you assemble an app the way the Hono docs do, and anything in those docs still applies. Plain JavaScript with full types.

```js
import { requestId } from 'hono/request-id'
import { secureHeaders } from 'hono/secure-headers'
import { z } from 'zod'
import {
  createRouter,
  config,
  logger,
  cors,
  bodyLimit,
  database,
  auth,
  passwordless,
  rateLimit,
  health,
  apiReference,
  onError,
  notFound,
  crud,
} from '@codingfriend1/hono-kit'
import { d1 } from '@codingfriend1/hono-kit/d1'
import { note } from './notes/note.table.js'

const app = createRouter()

app.use(requestId())
app.use(config({ STRIPE_KEY: z.string() })) // validates the env into c.var.config
app.use(logger()) // JSON logs tied to the request ID
app.use(secureHeaders())
app.use(cors()) // ALLOWED_ORIGINS from config
app.use(bodyLimit()) // 1 MB, 413 as Problem Details
app.use(database(d1())) // c.var.db
app.use(auth(passwordless())) // c.var.auth
app.use('/notes/*', rateLimit())

const routes = app
  .route('/', health()) // /health and /ready
  .route('/auth', auth.routes())
  .route('/notes', crud(note, { ownedBy: 'userId' }))

app.doc31('/openapi.json', { openapi: '3.1.0', info: { title: 'My API', version: '1.0.0' } })
app.get('/docs', apiReference())

app.onError(onError()) // every error becomes Problem Details
app.notFound(notFound())

export default app
/** @typedef {typeof routes} AppType */
```

Start from the [hono-startup](https://github.com/codingfriend1/hono-startup) template rather than from scratch.

## Install

```sh
npm install @codingfriend1/hono-kit hono zod drizzle-orm@rc
```

Requires Hono 5, Zod 4, Drizzle ORM 1.0, and Node.js 22.13 or later for tests. For Neon, also install `pg`, and `@electric-sql/pglite` for tests.

## Parts

Each takes an optional options object with sensible defaults.

| Part                                             | Kind        | Does                                                                                                                                       |
| ------------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `createRouter()`                                 | router      | `new OpenAPIHono({ defaultHook: validationHook })`: validation errors become 422 problems                                                  |
| `config(shape?)`                                 | middleware  | Validates APP_NAME, APP_URL, ALLOWED_ORIGINS, ENVIRONMENT, LOG_LEVEL, plus your fields, into `c.var.config`. Fails with one readable error |
| `logger({ level? })`                             | middleware  | `c.var.logger` and one JSON line per request. 5xx errors include the stack                                                                 |
| `cors(options?)`                                 | middleware  | Hono's CORS with ALLOWED_ORIGINS and credentials. Any Hono CORS option overrides                                                           |
| `bodyLimit({ maxSize? })`                        | middleware  | Hono's body limit with a 413 problem                                                                                                       |
| `database(adapter)`                              | middleware  | `c.var.db` per request. Adapters: `d1({ binding? })` from `/d1`, `neon({ binding? })` from `/neon`                                         |
| `auth(preset)`                                   | middleware  | `c.var.auth`, the Better Auth instance for this request                                                                                    |
| `auth.routes()`                                  | router      | Better Auth's endpoints, with its errors converted to Problem Details                                                                      |
| `passwordless(options?)`                         | auth preset | Email codes, passkeys, roles, Turnstile, database-backed rate limits                                                                       |
| `requireAuth(...roles)`, `requireRole(...roles)` | middleware  | 401 when signed out, 403 when banned or missing a role                                                                                     |
| `optionalAuth()`                                 | middleware  | Loads `c.var.user` if signed in                                                                                                            |
| `rateLimit({ binding?, key? })`                  | middleware  | Workers Rate Limiting binding, per user or IP                                                                                              |
| `health()`                                       | router      | `/health` and `/ready`                                                                                                                     |
| `crud(table, options?)`                          | router      | List, get, create, update, delete with cursor pagination                                                                                   |
| `apiReference({ sources? })`                     | handler     | Scalar API reference for your spec and Better Auth's                                                                                       |
| `onError()`, `notFound()`                        | handlers    | Problem Details for every error                                                                                                            |

Other modules: `/d1` and `/neon` (adapter, column helpers, auth tables), `/d1/test` and `/neon/test` (`testDatabase()`), `/test` (`testApp()`), `/client` (`createClient()` and `Client<AppType>`).

`c.var.db`, `c.var.user`, `c.var.config`, `c.var.logger`, and `c.var.auth` are typed in every handler, with no generics. Importing `/d1` or `/neon` sets the database type.

## Feature routers

```js
import { createRoute, z } from '@hono/zod-openapi'
import { createRouter, crud, requireAuth, requireRole, currentUser } from '@codingfriend1/hono-kit'

export const notes = createRouter()
  .use(requireAuth())
  .route('/', crud(note, { ownedBy: 'userId' }))
  .openapi(createRoute({ method: 'post', path: '/{id}/archive', middleware: [requireRole('admin')], ... }),
    async (c) => { /* c.var.db, currentUser(c), c.var.logger */ })
```

Chain calls so `hc` gets the route types, as the [Hono RPC docs](https://hono.dev/docs/guides/rpc) describe.

## crud(table, options)

The table needs an `id()` primary key.

| Option     | Default                  |                                                                        |
| ---------- | ------------------------ | ---------------------------------------------------------------------- |
| `ownedBy`  | none                     | Column with the owner's user ID. Rows are scoped to the signed-in user |
| `auth`     | `true`                   | `false` for public routes, or a list of roles                          |
| `fields`   | `{}`                     | Extra input rules, such as `{ title: (s) => s.min(1) }`                |
| `readOnly` | `[]`                     | Fields clients can't set. `id`, timestamps, and the owner always are   |
| `only`     | all five                 | Such as `['list', 'get']`                                              |
| `order`    | `desc`                   | Newest first                                                           |
| `page`     | `{ size: 20, max: 100 }` |                                                                        |

## Auth

```js
app.use(
  auth(
    passwordless({
      passkey: { rpID: 'example.com' }, // share passkeys across subdomains
      plugins: [twoFactor()], // any Better Auth plugin
      options: (c) => ({
        socialProviders: {
          github: { clientId: c.env.GITHUB_ID, clientSecret: c.env.GITHUB_SECRET },
        },
      }),
    }),
  ),
)
app.route('/auth', auth.routes())
```

Reads BETTER_AUTH_SECRET, EMAIL_FROM, and TURNSTILE_SECRET_KEY (required in production). Other options: `basePath`, `adminRoles`, `defaultRole`, `otpEmail`, and `otpExpiresIn`. To write your own preset, start from `passwordlessOptions(c)`.

## Errors

```js
import { problems, problemDetails } from '@codingfriend1/hono-kit'

throw problems.create('NOT_FOUND', { detail: 'Note 42 does not exist' })
throw problemDetails({ status: 402, detail: 'Upgrade to continue' })
```

Built-in problems: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`, and `UNAVAILABLE`. For your own, use `createProblemTypeRegistry`.

## Pagination

```js
import { paginate, pageQuery, pageOf } from '@codingfriend1/hono-kit'

const { limit, cursor } = c.req.valid('query') // from pageQuery()
const page = await paginate(c.var.db.select().from(note), { column: note.id, limit, cursor })
// { items, nextCursor }
```

## Testing

```js
import { testApp } from '@codingfriend1/hono-kit/test'
import { testDatabase } from '@codingfriend1/hono-kit/d1/test'

const { request, fetch, signIn, emails } = testApp(app, { db: await testDatabase() })
const cookie = await signIn('admin@example.com', { role: 'admin' })
```

## Typing your own settings

```ts
// any .d.ts file
declare module '@codingfriend1/hono-kit/types' {
  interface Register {
    config: { STRIPE_KEY: string }
  }
}
```

## Development

`npm run check` lints, type checks, tests on SQLite and Postgres, and rebuilds `types/`. Commit `types/` with your changes.

## License

[MIT](LICENSE)
