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
  rateLimit,
  health,
  apiReference,
  onError,
  notFound,
  crud,
} from '@codingfriend1/hono-kit'
import { d1 } from '@codingfriend1/hono-kit/d1'
import { createAuth } from './auth.js'
import { note } from './notes/note.table.js'

const app = createRouter()

app.use(requestId())
app.use(config({ STRIPE_KEY: z.string() })) // validates the env into c.var.config
app.use(logger()) // logs tied to the request ID: JSON objects in production, indented text in development
app.use(secureHeaders())
app.use(cors()) // ALLOWED_ORIGINS from config
app.use(bodyLimit()) // 1 MB, 413 as Problem Details
app.use(database(d1())) // c.var.db
app.use(auth(createAuth)) // c.var.auth, your Better Auth setup
app.use('/notes/*', rateLimit())

const routes = app
  .route('/', health()) // /health and /ready
  .route('/api/auth', auth.routes())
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
npm install @codingfriend1/hono-kit hono zod better-auth drizzle-orm@rc
```

Requires Hono 5, Zod 4, Drizzle ORM 1.0, and Node.js 22.13 or later for tests. For Neon, also install `pg`, and `@electric-sql/pglite` for tests.

## Parts

Each takes an optional options object with sensible defaults.

| Part                                             | Kind       | Does                                                                                                                                       |
| ------------------------------------------------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `createRouter()`                                 | router     | `new OpenAPIHono({ defaultHook: validationHook })`: validation errors become 422 problems                                                  |
| `config(shape?)`                                 | middleware | Validates APP_NAME, APP_URL, ALLOWED_ORIGINS, ENVIRONMENT, LOG_LEVEL, plus your fields, into `c.var.config`. Fails with one readable error |
| `logger({ level?, format? })`                    | middleware | `c.var.logger` and one line per request. JSON objects, or indented text when ENVIRONMENT is `development`. 5xx errors include the stack    |
| `cors(options?)`                                 | middleware | Hono's CORS with ALLOWED_ORIGINS and credentials. Any Hono CORS option overrides                                                           |
| `bodyLimit({ maxSize? })`                        | middleware | Hono's body limit with a 413 problem                                                                                                       |
| `database(adapter)`                              | middleware | `c.var.db` per request. Adapters: `d1({ binding? })` from `/d1`, `neon({ binding? })` from `/neon`                                         |
| `auth(createAuth)`                               | middleware | `c.var.auth`, from your `(c) => betterAuth({ ... })`, created on first use in each request                                                 |
| `auth.routes()`                                  | router     | Better Auth's endpoints, with its errors converted to Problem Details                                                                      |
| `authDatabase(c)`                                | helper     | Better Auth's `database` option: Drizzle on `c.var.db` with the auth tables, for D1 or Neon                                                |
| `requireAuth(...roles)`, `requireRole(...roles)` | middleware | 401 when signed out, 403 when banned or missing a role                                                                                     |
| `optionalAuth()`                                 | middleware | Loads `c.var.user` if signed in                                                                                                            |
| `rateLimit({ binding?, key? })`                  | middleware | Workers Rate Limiting binding, per user or IP                                                                                              |
| `health()`                                       | router     | `/health` and `/ready`                                                                                                                     |
| `crud(table, options?)`                          | router     | List, get, create, update, delete with cursor pagination                                                                                   |
| `apiReference({ sources? })`                     | handler    | Scalar API reference for your spec and Better Auth's                                                                                       |
| `onError()`, `notFound()`                        | handlers   | Problem Details for every error                                                                                                            |

Helpers: `list(item?)` reads a comma-separated var into an array, checking each item (`list(z.email())`); `flag()` reads `"true"`/`"false"`.

Other modules: `/d1` and `/neon` (adapter, column helpers, auth tables), `/d1/test` and `/neon/test` (`testDatabase()`), `/test` (`testApp()`), `/client` (`createClient()` and `Client<AppType>`), `/cli` (helpers for Node scripts, below).

`c.var.db`, `c.var.user`, `c.var.config`, `c.var.logger`, and `c.var.auth` are typed in every handler, with no generics. Importing `/d1` or `/neon` sets the database type.

## Feature routers

```js
import { createRoute, z } from '@hono/zod-openapi'
import { createRouter, crud, requireRole, currentUser } from '@codingfriend1/hono-kit'

export const notes = createRouter()
  .route('/', crud(note, { ownedBy: 'userId' })) // crud requires sign-in by default
  .openapi(createRoute({ method: 'post', path: '/{id}/archive', middleware: [requireRole('admin')], ... }),
    async (c) => { /* c.var.db, currentUser(c), c.var.logger */ })
```

Chain calls so `hc` gets the route types, as the [Hono RPC docs](https://hono.dev/docs/guides/rpc) describe. Put middleware in each route's `middleware`, or call `router.use()` as its own statement: in Hono 5, chaining after `.use()` drops the route types.

## crud(table, options)

The table needs an `id()` primary key.

| Option       | Default                  |                                                                              |
| ------------ | ------------------------ | ---------------------------------------------------------------------------- |
| `ownedBy`    | none                     | Column with the owner's user ID. Rows are scoped to the signed-in user       |
| `auth`       | `true`                   | `false` for public routes, or a list of roles                                |
| `middleware` | none                     | More middleware after the sign-in check, as in `createRoute({ middleware })` |
| `fields`     | `{}`                     | Extra input rules, such as `{ title: (s) => s.min(1) }`                      |
| `readOnly`   | `[]`                     | Fields clients can't set. `id`, timestamps, and the owner always are         |
| `only`       | all five                 | Such as `['list', 'get']`                                                    |
| `order`      | `desc`                   | Newest first                                                                 |
| `page`       | `{ size: 20, max: 100 }` |                                                                              |

## Auth

Your Better Auth configuration stays in your project, so every option is in view. The kit supplies the pieces that connect it to Hono and Workers.

```js
// src/auth.js
import { betterAuth } from 'better-auth'
import { emailOTP } from 'better-auth/plugins/email-otp'
import { admin } from 'better-auth/plugins/admin'
import { authDatabase, sendEmail } from '@codingfriend1/hono-kit'

export const createAuth = (c) =>
  betterAuth({
    baseURL: c.var.config.APP_URL,
    basePath: '/api/auth',
    secret: c.env.BETTER_AUTH_SECRET,
    database: authDatabase(c), // Drizzle on c.var.db with the kit's auth tables
    advanced: { ipAddress: { ipAddressHeaders: ['cf-connecting-ip'] } },
    plugins: [
      emailOTP({ sendVerificationOTP: ({ email, otp }) => sendEmail(c.env, { to: email, ... }) }),
      admin(), // roles for requireAuth('admin')
    ],
  })

// src/index.js
app.use(auth(createAuth))
app.route('/api/auth', auth.routes()) // errors become Problem Details; redirects pass through
```

The [hono-startup](https://github.com/codingfriend1/hono-startup) template has a complete `src/auth.js` with email codes, magic links, passkeys, roles, Turnstile, and database-backed rate limits. The `/d1` and `/neon` auth tables match Better Auth's core schema plus the admin and passkey plugins; add tables for other plugins next to your own.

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

const { request, fetch, signIn, emails } = testApp(app, { db: await testDatabase() }) // authPath defaults to /api/auth
const cookie = await signIn('admin@example.com', { role: 'admin' })
```

## Relational queries

Pass your [Drizzle relations](https://orm.drizzle.team/docs/relations-v2) to the adapter (and to `testDatabase()` in tests) to use [`c.var.db.query`](https://orm.drizzle.team/docs/rqb-v2):

```js
// src/db.js
export const relations = defineRelations({ user, note }, (r) => ({
  note: { author: r.one.user({ from: r.note.userId, to: r.user.id }) },
}))
app.use(database(d1({ relations })))

// in a route
const notes = await c.var.db.query.note.findMany({
  with: { author: true },
  where: { title: { like: 'A%' } },
})
```

For types, register them once in any `.d.ts` file:

```ts
declare module '@codingfriend1/hono-kit/types' {
  interface Register {
    relations: typeof import('./src/db.js').relations
  }
}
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

## Command line

The `hono-kit` command works on the Wrangler configs in your project folder (`wrangler.jsonc`, and any others such as a gitignored `wrangler.private.jsonc`). Each config offers a local target and one per environment in its `env` section. When more than one fits, it asks which; `--env` and `--config` (a file name, or `private` for `wrangler.private.jsonc`) answer up front. It prints the Worker and databases before acting, and asks you to type the Worker's name before changing a deployed one (`--yes` skips that, for CI).

```jsonc
// package.json
"scripts": {
  "env": "hono-kit env",
  "dev": "hono-kit wrangler --only local dev",
  "deploy": "hono-kit wrangler --only deployed --check-env deploy",
  "db:migrate": "hono-kit wrangler d1 migrations apply DB"
}
```

- **`hono-kit wrangler <command>`** runs any Wrangler command on the chosen target, adding `--config`, `--env`, and for `d1` commands `--local` or `--remote`. `--only local|deployed` limits the choice, and `--check-env` runs the check below first and stops on problems.
- **`hono-kit env`** checks a target's settings. Vars and local secrets are validated with the Zod fields your app passes to `config()` (exported as `settings` from `src/settings.js`, or `--settings path`), with `.describe()` text shown beside problems. Secrets are the names in the config's [`secrets.required`](https://developers.cloudflare.com/workers/wrangler/configuration/): read from `.dev.vars` locally, and from `wrangler secret list` for deployed targets. It also flags a secret left in `vars` and example values (`example.com`, an all-zero database id) in a deployed environment. In a terminal it offers to generate or type missing secrets, into `.dev.vars` or with `wrangler secret put`. `--check` asks nothing and exits 1 on any problem.

Your own scripts can use the same steps:

```js
import { chooseTarget, confirmTarget, targetArgs, wrangler } from '@codingfriend1/hono-kit/cli'

const target = await chooseTarget({ env: values.env, config: values.config })
await confirmTarget(target, { action: `Make ${email} an admin`, yes: values.yes })
wrangler([
  'd1',
  'execute',
  'DB',
  ...targetArgs(target),
  target.remote ? '--remote' : '--local',
  '--command',
  sql,
])
```

## Development

`npm run check` lints, type checks, tests on SQLite and Postgres, and rebuilds `types/`. Commit `types/` with your changes.

## License

[MIT](LICENSE)
