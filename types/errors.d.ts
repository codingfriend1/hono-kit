import { createProblemTypeRegistry, problemDetails } from 'hono-problem-details';
/**
 * Every error response is RFC 9457 Problem Details (`application/problem+json`).
 * Throw `problems.create(...)`, `problemDetails(...)`, or Hono's `HTTPException`.
 * Anything else becomes a generic 500, so internals never leak.
 */
export { problemDetails, createProblemTypeRegistry };
export type ProblemKey = 'BAD_REQUEST' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'PAYLOAD_TOO_LARGE' | 'RATE_LIMITED' | 'UNAVAILABLE';
export type ProblemOptions = {
    detail?: string;
    instance?: string;
    extensions?: Record<string, unknown>;
};
/**
 * @typedef {'BAD_REQUEST' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'PAYLOAD_TOO_LARGE' | 'RATE_LIMITED' | 'UNAVAILABLE'} ProblemKey
 * @typedef {{ detail?: string, instance?: string, extensions?: Record<string, unknown> }} ProblemOptions
 */
/**
 * Common problems. Each has a stable `type` and a `code` clients can switch on.
 *
 * @type {{ create: (key: ProblemKey, options?: ProblemOptions) => import('hono-problem-details').ProblemDetailsError, types: () => ProblemKey[] }}
 */
export declare const problems: {
    create: (key: ProblemKey, options?: ProblemOptions) => import('hono-problem-details').ProblemDetailsError;
    types: () => ProblemKey[];
};
/**
 * For `app.onError()`: every error becomes Problem Details. Unexpected errors become
 * a generic 500; `logger()` records the details.
 */
export declare const onError: () => import("hono").ErrorHandler;
/** For `app.notFound()`: unknown routes become a 404 problem. */
export declare const notFound: () => () => never;
/**
 * For `new OpenAPIHono({ defaultHook: validationHook })`: invalid input becomes
 * a 422 problem with an `errors` array of `{ field, message, code }`.
 */
export declare const validationHook: (result: {
    success: true;
    data: unknown;
} | {
    success: false;
    error: {
        readonly issues: ReadonlyArray<{
            readonly path: ReadonlyArray<PropertyKey>;
            readonly message: string;
            readonly code?: string;
        }>;
    };
}, c: import("hono").Context) => Response | undefined;
