import type { Hono, Schema } from 'hono'
import type { MergeSchemaPath } from 'hono/types'
import type { Logger } from './logger.js'
import type { BaseConfig } from './config.js'

/**
 * Projects and adapters add types here through declaration merging.
 * Importing `@codingfriend1/hono-kit/d1` or `/neon` registers the database type automatically.
 *
 * @example
 * declare module '@codingfriend1/hono-kit/types' {
 *   interface Register { config: { STRIPE_KEY: string } }
 * }
 */
export interface Register {}

type Registered<K extends string, Fallback> = Register extends Record<K, infer T> ? T : Fallback

/** The Drizzle database for this project. */
export type Db = Registered<'db', any>

/** Settings from `wrangler.jsonc` and secrets, after validation. */
export type Config = BaseConfig & Registered<'config', Record<string, unknown>>

export interface User {
  id: string
  email: string
  name: string
  emailVerified: boolean
  image?: string | null
  role?: string | null
  banned?: boolean | null
  createdAt: Date
  updatedAt: Date
}

export interface Session {
  id: string
  userId: string
  token: string
  expiresAt: Date
  ipAddress?: string | null
  userAgent?: string | null
}

export interface KitVariables {
  requestId: string
  logger: Logger
  config: Config
  db: Db
  /** The Better Auth instance for this request, set by `auth()`. */
  auth: Registered<'auth', import('better-auth').Auth>
  /** Set by `requireAuth()` or `optionalAuth()`; undefined before the session is loaded. */
  user: User | null
  session: Session | null
}

// Types `c.var` in every Hono app and router, with no generics needed.
declare module 'hono' {
  interface ContextVariableMap extends KitVariables {}
}

export type KitEnv = { Variables: KitVariables }

export type Routes = Record<string, Hono<any, any, any>>

/** The combined route schema of every mounted router, which `hc` uses for its types. */
export type MountedSchema<R extends Routes> = {
  [K in keyof R & string]: R[K] extends Hono<any, infer S extends Schema, any>
    ? MergeSchemaPath<S, K>
    : never
}[keyof R & string]
