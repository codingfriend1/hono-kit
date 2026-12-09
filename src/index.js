// Middleware and handlers, in the order they usually go
export { config, defineConfig, baseConfig, list, flag } from './config.js'
export { logger, createLogger, serializeError } from './logger.js'
export { cors, bodyLimit, database, rateLimit, health, apiReference } from './middleware.js'
export {
  auth,
  passwordless,
  passwordlessOptions,
  requireAuth,
  requireRole,
  optionalAuth,
  currentUser,
  hasRole,
} from './auth.js'
export {
  onError,
  notFound,
  validationHook,
  problems,
  problemDetails,
  createProblemTypeRegistry,
} from './errors.js'

// Routes
export { createRouter } from './router.js'
export { crud } from './crud.js'
export { paginate, pageQuery, pageOf } from './pagination.js'

// Helpers
export { sendEmail } from './email.js'
