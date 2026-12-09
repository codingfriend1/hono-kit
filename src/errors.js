import {
  createProblemTypeRegistry,
  problemDetails,
  problemDetailsHandler,
} from 'hono-problem-details'
import { zodProblemHook } from 'hono-problem-details/zod'

/**
 * Every error response is RFC 9457 Problem Details (`application/problem+json`).
 * Throw `problems.create(...)`, `problemDetails(...)`, or Hono's `HTTPException`.
 * Anything else becomes a generic 500, so internals never leak.
 */
export { problemDetails, createProblemTypeRegistry }

/**
 * @typedef {'BAD_REQUEST' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT' | 'PAYLOAD_TOO_LARGE' | 'RATE_LIMITED' | 'UNAVAILABLE'} ProblemKey
 * @typedef {{ detail?: string, instance?: string, extensions?: Record<string, unknown> }} ProblemOptions
 */

/**
 * Common problems. Each has a stable `type` and a `code` clients can switch on.
 *
 * @type {{ create: (key: ProblemKey, options?: ProblemOptions) => import('hono-problem-details').ProblemDetailsError, types: () => ProblemKey[] }}
 */
export const problems = createProblemTypeRegistry(
  {
    BAD_REQUEST: { type: '/problems/bad-request', status: 400, title: 'Bad Request' },
    UNAUTHORIZED: { type: '/problems/unauthorized', status: 401, title: 'Unauthorized' },
    FORBIDDEN: { type: '/problems/forbidden', status: 403, title: 'Forbidden' },
    NOT_FOUND: { type: '/problems/not-found', status: 404, title: 'Not Found' },
    CONFLICT: { type: '/problems/conflict', status: 409, title: 'Conflict' },
    PAYLOAD_TOO_LARGE: {
      type: '/problems/payload-too-large',
      status: 413,
      title: 'Payload Too Large',
    },
    RATE_LIMITED: { type: '/problems/rate-limited', status: 429, title: 'Too Many Requests' },
    UNAVAILABLE: { type: '/problems/unavailable', status: 503, title: 'Service Unavailable' },
  },
  { autoCode: true },
)

/**
 * For `app.onError()`: every error becomes Problem Details. Unexpected errors become
 * a generic 500; `logger()` records the details.
 */
export const onError = () => problemDetailsHandler({ autoInstance: true })

/** For `app.notFound()`: unknown routes become a 404 problem. */
export const notFound = () => () => {
  throw problems.create('NOT_FOUND', { detail: 'No route matches this path' })
}

/**
 * For `new OpenAPIHono({ defaultHook: validationHook })`: invalid input becomes
 * a 422 problem with an `errors` array of `{ field, message, code }`.
 */
export const validationHook = zodProblemHook()
