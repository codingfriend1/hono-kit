export type Context = import('hono').Context;
/** @typedef {import('hono').Context} Context */
/**
 * Better Auth's database option for this request: the Drizzle adapter on `c.var.db`,
 * with the provider and auth tables of the adapter passed to `database()`.
 * Works the same on D1 and Neon. Use after `database()`.
 *
 * @example betterAuth({ database: authDatabase(c), ... })
 *
 * @param {Context} c
 */
export declare function authDatabase(c: Context): (options: import("better-auth").BetterAuthOptions) => import("better-auth").DBAdapter<import("better-auth").BetterAuthOptions>;
export declare function auth(createAuth: (c: Context) => any): import("hono").MiddlewareHandler<any, string, {}, Response>;
export declare namespace auth {
    var routes: () => import("hono/hono-base").HonoBase<{}, {
        "/*": {
            $get: {
                output: {};
                outputFormat: string;
                status: import("hono/utils/http-status").StatusCode;
                input: {};
            };
            $post: {
                output: {};
                outputFormat: string;
                status: import("hono/utils/http-status").StatusCode;
                input: {};
            };
        };
    }, "/", "/*">;
}
/** Middleware: loads the session if there is one, so routes can check `c.var.user`. */
export declare const optionalAuth: () => import("hono").MiddlewareHandler<any, string, {}, Response>;
/**
 * Middleware: rejects the request with a 401 problem unless someone is signed in, and
 * with a 403 problem if the account is banned or lacks every listed role.
 *
 * @example notes.use(requireAuth())
 * @example admin.use(requireAuth('admin'))
 *
 * @param {...string} roles
 */
export declare const requireAuth: (...roles: string[]) => import("hono").MiddlewareHandler<any, string, {}, Response>;
/** Same as `requireAuth(...roles)`. */
export declare const requireRole: (/** @type {string[]} */ ...roles: string[]) => import("hono").MiddlewareHandler<any, string, {}, Response>;
/**
 * Whether the user has any of the roles. Better Auth stores several roles comma-separated.
 *
 * @param {{ role?: string | null }} user
 * @param {...string} roles
 */
export declare const hasRole: (user: {
    role?: string | null;
}, ...roles: string[]) => boolean;
/**
 * The signed-in user. Use in routes behind `requireAuth()`.
 *
 * @param {Context} c
 */
export declare function currentUser(c: Context): import("./types.js").User;
