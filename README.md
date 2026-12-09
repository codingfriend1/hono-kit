# hono-kit

Assemble production-ready [Hono](https://hono.dev) APIs on Cloudflare Workers from parts and configuration. Plain JavaScript with full types.

```js
import { createApp, crud, passwordless } from '@codingfriend1/hono-kit'
import { database } from '@codingfriend1/hono-kit/d1'
import { note } from './notes/note.table.js'

const app = createApp({
  db: database(),
  auth: passwordless(),
  routes: {
    '/notes': crud(note, { ownedBy: 'userId' }),
  },
})

export default app
```

That app has request IDs, JSON request logs, security headers, CORS, a body size limit, edge rate limiting, [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html) for every error, `/health` and `/ready`, email-code and passkey sign-in with roles, five validated and documented note routes with cursor pagination, and an API reference at `/docs`.

Start from the [hono-startup](https://github.com/codingfriend1/hono-startup) template rather than from scratch.

## Install

```sh
npm install @codingfriend1/hono-kit hono zod drizzle-orm@rc
```

Requires Hono 5, Zod 4, Drizzle ORM 1.0, and Node.js 22.13 or later for tests. For Neon, also install `pg`, and `@electric-sql/pglite` for tests.

## Modules

| Import                    | Gives you                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `@codingfriend1/hono-kit` | `createApp`, `crud`, `createRouter`, `passwordless`, `requireAuth`, `requireRole`, `problems`, `paginate`, and more |
| `/d1`                     | D1 adapter `database()`, SQLite column helpers, and auth tables                                                     |
| `/neon`                   | Neon through Hyperdrive adapter `database()`, Postgres column helpers, and auth tables                              |
| `/d1/test`, `/neon/test`  | `testDatabase()`: node:sqlite or PGlite in memory, with your migrations applied                                     |
| `/test`                   | `testApp()`: test settings, captured emails, `signIn()`                                                             |
| `/client`                 | `createClient()` and the `Client<AppType>` type for `hc`                                                            |

Re-export `/d1` or `/neon` from one file in your project, such as `src/db.js`. Table files import from there, so switching databases is a one-line change. Importing an adapter also types `c.var.db` everywhere.

## createApp(options)

| Option        | Default                                     |                                           |
| ------------- | ------------------------------------------- | ----------------------------------------- |
| `db`          | required                                    | `database()` from `/d1` or `/neon`        |
| `routes`      | required                                    | Routers by path. Their types flow to `hc` |
| `auth`        | none                                        | `passwordless()`                          |
| `config`      | `{}`                                        | Extra Zod fields to validate from the env |
| `rateLimit`   | `{ binding: 'RATE_LIMITER', paths: ['*'] }` | `false` to turn off                       |
| `maxBodySize` | 1 MB                                        |                                           |
| `docs`        | app name, `1.0.0`                           | OpenAPI title and version                 |

Settings always read from the env: `APP_NAME`, `APP_URL`, `ALLOWED_ORIGINS` (comma-separated), `ENVIRONMENT`, `LOG_LEVEL`, and `DOCS_ENABLED`. `passwordless()` adds `BETTER_AUTH_SECRET`, `EMAIL_FROM`, and `TURNSTILE_SECRET_KEY` (required in production). Missing or invalid settings fail with one readable error. Read them in routes as `c.var.config`.

## crud(table, options)

List, create, get, update, and delete routes, validated with schemas generated from the table, documented in OpenAPI, and typed for `hc`. The table needs an `id()` primary key.

| Option     | Default                  |                                                                        |
| ---------- | ------------------------ | ---------------------------------------------------------------------- |
| `ownedBy`  | none                     | Column with the owner's user ID. Rows are scoped to the signed-in user |
| `auth`     | `true`                   | `false` for public routes, or a list of roles                          |
| `fields`   | `{}`                     | Extra input rules, such as `{ title: (s) => s.min(1) }`                |
| `readOnly` | `[]`                     | Fields clients can't set. `id`, timestamps, and the owner always are   |
| `only`     | all five                 | Such as `['list', 'get']`                                              |
| `order`    | `desc`                   | Newest first                                                           |
| `page`     | `{ size: 20, max: 100 }` |                                                                        |

For anything custom, write routes with `createRouter()` and `createRoute()`, and mount both:

```js
const notesRoutes = createRouter()
  .route('/', crud(note, { ownedBy: 'userId', only: ['get', 'remove'] }))
  .openapi(searchRoute, async (c) => {
    /* ... */
  })
```

## Auth

`passwordless(options)` sets up Better Auth with email one-time codes, passkeys, roles (Better Auth's admin plugin), Turnstile on the code form, and database-backed rate limits. Better Auth's errors are converted to Problem Details.

```js
import { requireAuth, requireRole, currentUser } from '@codingfriend1/hono-kit'

createRoute({ method: 'get', path: '/me', middleware: [requireAuth()], ... })
createRoute({ method: 'get', path: '/stats', middleware: [requireRole('admin')], ... })
```

`requireAuth()` returns a 401 problem when signed out and a 403 problem when the account is banned or lacks a listed role. In handlers, `currentUser(c)` returns the user.

Options: `basePath` (`/auth`), `adminRoles` (`['admin']`), `defaultRole` (`user`), `passkey` (`{ rpID }` or `false`), `otpEmail`, `otpExpiresIn` (300 seconds), `plugins`, and `options` for anything else Better Auth accepts.

## Errors

```js
import { problems, problemDetails } from '@codingfriend1/hono-kit'

throw problems.create('NOT_FOUND', { detail: 'Note 42 does not exist' })
throw problemDetails({ status: 402, detail: 'Upgrade to continue' })
```

Built-in problems: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`, and `UNAVAILABLE`. For your own, use `createProblemTypeRegistry`. Validation errors are 422s with an `errors` array. Anything unexpected becomes a generic 500, and the stack goes only to the logs.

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

const { request, signIn, emails } = testApp(app, { db: await testDatabase() })
const cookie = await signIn('admin@example.com', { role: 'admin' })
```

## Typing extras

Add your own settings to `c.var.config` with declaration merging, in any `.d.ts` file:

```ts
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
