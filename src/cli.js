/**
 * Helpers for a project's Node scripts: pick which Wrangler config and environment to act on,
 * show it, and confirm before touching production. Used by `hono-kit env` and by scripts such
 * as `make-admin`. Not for the Worker.
 *
 * Targets come from the Wrangler config files in the project folder (`wrangler.jsonc`,
 * `wrangler.private.jsonc`, ...). Each file gives a local target, plus one per named
 * environment in its `env` section, such as `production`.
 */
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as prompts from '@clack/prompts'

/**
 * @typedef {object} Target
 * @property {string} config The Wrangler config file, such as `wrangler.private.jsonc`.
 * @property {string | undefined} env The Wrangler environment, or undefined for local.
 * @property {boolean} remote Whether it acts on deployed resources (any named environment).
 * @property {string} worker The Worker's name in that environment.
 * @property {string} label Such as `production (wrangler.private.jsonc)`.
 * @property {string[]} secrets Names of secrets in any environment of this config file
 *   (`secrets.required`), so a secret is known as one even where it isn't required.
 * @property {any} wrangler The resolved Wrangler config for that environment.
 */

/** @param {string} cwd */
async function loadWrangler(cwd) {
  const require = createRequire(join(cwd, 'package.json'))
  /** @type {any} */
  const wrangler = await import(pathToFileURL(require.resolve('wrangler')).href)
  return wrangler
}

/**
 * Wrangler config files in the folder, the committed example first.
 *
 * @param {string} [cwd]
 */
export const configFiles = (cwd = process.cwd()) =>
  readdirSync(cwd)
    .filter((name) => /^wrangler(\.[\w-]+)?\.(jsonc|json|toml)$/.test(name))
    .sort((a, b) => a.length - b.length || a.localeCompare(b))

/**
 * Every target the project's Wrangler configs offer.
 *
 * @param {string} [cwd]
 * @returns {Promise<Target[]>}
 */
export async function listTargets(cwd = process.cwd()) {
  const wrangler = await loadWrangler(cwd)
  /** @type {Target[]} */
  const targets = []
  for (const config of configFiles(cwd)) {
    const path = join(cwd, config)
    const { rawConfig } = wrangler.experimental_readRawConfig({ config: path })
    const envs = [undefined, ...Object.keys(rawConfig.env ?? {})]
    const resolved = envs.map((env) =>
      wrangler.unstable_readConfig({ config: path, env }, { hideWarnings: true }),
    )
    const secrets = [...new Set(resolved.flatMap((c) => c.secrets?.required ?? []))]
    for (const [index, env] of envs.entries()) {
      targets.push({
        config,
        env,
        remote: env !== undefined,
        worker: resolved[index].name,
        label: `${env ?? 'local'} (${config})`,
        secrets,
        wrangler: resolved[index],
      })
    }
  }
  return targets
}

/**
 * The target to act on: the one named by `env` and `config`, or else asks. With one choice
 * left it asks nothing. Without a terminal to ask in, it throws and says which flags to pass.
 *
 * @example const target = await chooseTarget({ env: values.env, config: values.config })
 *
 * @param {object} [options]
 * @param {string} [options.env] `local`, or an environment name such as `production`.
 * @param {string} [options.config] A config file, or `private` for `wrangler.private.jsonc`.
 * @param {(target: Target) => boolean} [options.filter] Only offer targets that pass.
 * @param {string} [options.question] What to ask. Defaults to "Where should this run?".
 * @param {string} [options.cwd]
 * @returns {Promise<Target>}
 */
export async function chooseTarget({ env, config, filter, question, cwd = process.cwd() } = {}) {
  const file = config && !config.includes('.') ? `wrangler.${config}.jsonc` : config
  const all = await listTargets(cwd)
  const matches = all.filter(
    (target) =>
      (!filter || filter(target)) &&
      (!file || target.config === file) &&
      (!env || (env === 'local' ? !target.remote : target.env === env)),
  )
  if (matches.length === 0) {
    const known = all.map((target) => target.label).join(', ')
    throw new Error(
      `No target matches${env ? ` --env ${env}` : ''}${file ? ` --config ${file}` : ''}. Known: ${known}`,
    )
  }
  if (matches.length === 1) return matches[0]
  if (!process.stdin.isTTY) {
    throw new Error(
      `Pick a target with --env (local or ${[...new Set(all.map((t) => t.env).filter(Boolean))].join(', ')}) and --config (${configFiles(cwd).join(', ')})`,
    )
  }
  const picked = await prompts.select({
    message: question ?? 'Where should this run?',
    options: matches.map((target, index) => ({
      value: index,
      label: target.label,
      hint: target.remote ? `deployed worker ${target.worker}` : 'your machine',
    })),
  })
  if (prompts.isCancel(picked)) process.exit(1)
  return matches[/** @type {number} */ (picked)]
}

/**
 * One line naming the target, its Worker, and its databases, printed before a script acts.
 *
 * @param {Target} target
 */
export function describeTarget(target) {
  const databases = [
    ...(target.wrangler.d1_databases ?? []).map(
      (/** @type {any} */ db) => `D1 ${db.database_name}`,
    ),
    ...(target.wrangler.hyperdrive ?? []).map((/** @type {any} */ h) => `Hyperdrive ${h.binding}`),
  ]
  return `${target.remote ? '⚠ ' : ''}${target.label} → worker ${target.worker}${databases.length ? `, ${databases.join(', ')}` : ''}${target.remote ? ' (deployed)' : ''}`
}

/**
 * Before changing a deployed target: prints what it is and asks to type the Worker's name.
 * Local targets and `yes` (for CI) skip the question. Exits when the answer doesn't match.
 *
 * @param {Target} target
 * @param {{ action: string, yes?: boolean }} options `action` says what will happen, such as
 *   `Make you@example.com an admin`.
 */
export async function confirmTarget(target, { action, yes = false }) {
  prompts.log.info(`${action}\n${describeTarget(target)}`)
  if (!target.remote || yes) return
  if (!process.stdin.isTTY)
    throw new Error('This changes a deployed Worker. Pass --yes to confirm.')
  const typed = await prompts.text({
    message: `Type ${target.worker} to confirm`,
    validate: (value) => (value === target.worker ? undefined : `That isn't ${target.worker}`),
  })
  if (prompts.isCancel(typed)) process.exit(1)
}

/**
 * Wrangler arguments that point a command at the target, such as
 * `['--config', 'wrangler.jsonc', '--env', 'production']`.
 *
 * @param {Target} target
 */
export const targetArgs = (target) => [
  '--config',
  target.config,
  ...(target.env ? ['--env', target.env] : []),
]

/**
 * Runs Wrangler from the project's node_modules.
 *
 * @param {string[]} args
 * @param {{ input?: string, cwd?: string }} [options]
 */
export function wrangler(args, { input, cwd = process.cwd() } = {}) {
  return execFileSync('npx', ['wrangler', ...args], {
    cwd,
    input,
    encoding: 'utf8',
    stdio: [input === undefined ? 'inherit' : 'pipe', 'pipe', 'pipe'],
  })
}

/**
 * Values in a `.dev.vars` file (`NAME=value` lines, `#` comments, optional quotes).
 *
 * @param {string} path
 * @returns {Record<string, string>}
 */
export function readDevVars(path) {
  if (!existsSync(path)) return {}
  /** @type {Record<string, string>} */
  const values = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*?)\s*$/)
    if (match && !line.trimStart().startsWith('#')) {
      values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2')
    }
  }
  return values
}

/**
 * Problems in the target's bindings: example ids left in a deployed config.
 *
 * @param {Target} target
 * @returns {string[]}
 */
export function bindingProblems(target) {
  if (!target.remote) return []
  const ids = [
    ...(target.wrangler.d1_databases ?? []).map((/** @type {any} */ db) => [
      `D1 ${db.binding}`,
      db.database_id,
    ]),
    ...(target.wrangler.hyperdrive ?? []).map((/** @type {any} */ h) => [
      `Hyperdrive ${h.binding}`,
      h.id,
    ]),
    ...(target.wrangler.kv_namespaces ?? []).map((/** @type {any} */ kv) => [
      `KV ${kv.binding}`,
      kv.id,
    ]),
  ]
  return ids
    .filter(([, id]) => isPlaceholder(id))
    .map(([name, id]) => `${name} still has the example id ${id}`)
}

/** Values left over from an example config, which a deployed target must not use. */
const PLACEHOLDER =
  /(^|[@./])example\.(com|org|net)\b|replace-me|changeme|^0{8}-0{4}-0{4}-0{4}-0{12}$/i

/**
 * Whether a value looks like an example left in a config, such as `api.example.com` or an
 * all-zero database id.
 *
 * @param {unknown} value
 */
export const isPlaceholder = (value) => PLACEHOLDER.test(String(value ?? ''))

export { prompts }
