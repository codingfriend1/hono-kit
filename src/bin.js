#!/usr/bin/env node
/**
 * The `hono-kit` command. `hono-kit wrangler <command>` runs Wrangler on a target it asks for
 * (see runWrangler below). `hono-kit env` checks one Wrangler config and environment against the app's settings, and
 * offers to set missing secrets.
 *
 * - Vars and local secrets are validated with the app's Zod fields (the object passed to
 *   `config()`), plus the kit's base settings. `.describe()` text is shown next to problems.
 * - Secrets are the names in the config's `secrets.required` (Wrangler's own list: `wrangler
 *   deploy` refuses to deploy without them). Locally they're read from `.dev.vars`; for a
 *   deployed environment, `wrangler secret list` says which are set.
 * - A deployed environment must not keep example values (`example.com`, all-zero ids), and
 *   no secret may sit in the config's vars, which is committed.
 *
 *   hono-kit env                                       asks which target, checks, offers fixes
 *   hono-kit env --env production --config private     names the target
 *   hono-kit env --check --env production              no questions; exits 1 on problems
 *
 * --settings names the module exporting `settings` (default src/settings.js).
 */
import { randomBytes } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { z } from 'zod'
import { baseConfig } from './config.js'

const envOptions = /** @type {const} */ ({
  settings: { type: 'string', default: 'src/settings.js' },
  env: { type: 'string' },
  config: { type: 'string' },
  check: { type: 'boolean', default: false },
})
import {
  bindingProblems,
  chooseTarget,
  confirmTarget,
  describeTarget,
  isPlaceholder,
  prompts,
  readDevVars,
  targetArgs,
  wrangler,
} from './cli.js'

const [command, ...rest] = process.argv.slice(2)

const USAGE = `Usage:
  hono-kit env [--env local|NAME] [--config FILE|private] [--check]
  hono-kit wrangler [--env local|NAME] [--config FILE|private] [--only local|deployed] [--check-env] [--yes] <wrangler command...>`

try {
  if (command === 'env') {
    const { values } = parseArgs({ args: rest, options: envOptions })
    const target = await chooseTarget({
      env: values.env,
      config: values.config,
      question: 'Which settings should be checked?',
    })
    process.exitCode = await checkEnv(target, values)
  } else if (command === 'wrangler') {
    process.exitCode = await runWrangler(rest)
  } else {
    console.error(USAGE)
    process.exitCode = 1
  }
} catch (error) {
  prompts.log.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}

/**
 * `hono-kit wrangler <command>`: runs a Wrangler command on a target it asks for (or that
 * --env and --config name), with a banner first, and asks to type the Worker's name before
 * acting on a deployed one. `d1` commands get `--local` or `--remote` to match.
 *
 * @example hono-kit wrangler --only deployed --check-env deploy
 *
 * @param {string[]} args
 */
async function runWrangler(args) {
  /** @type {Record<string, string | boolean>} */
  const own = {}
  /** @type {string[]} */
  const passed = []
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    const [name, inline] = arg.split('=', 2)
    if (['--env', '--config', '--only'].includes(name)) own[name.slice(2)] = inline ?? args[++i]
    else if (['--yes', '--check-env'].includes(arg)) own[arg.slice(2)] = true
    else passed.push(arg)
  }
  if (!passed.length) throw new Error(USAGE)
  const only = own.only
  const target = await chooseTarget({
    env: /** @type {string | undefined} */ (own.env ?? (only === 'local' ? 'local' : undefined)),
    config: /** @type {string | undefined} */ (own.config),
    filter: only === 'deployed' ? (t) => t.remote : undefined,
    question: `Where should \`wrangler ${passed[0]}\` run?`,
  })
  if (own['check-env'] && (await checkEnv(target, { check: true })) !== 0) {
    prompts.log.error('Fix the settings above first (npm run env).')
    return 1
  }
  await confirmTarget(target, { action: `wrangler ${passed.join(' ')}`, yes: Boolean(own.yes) })
  const d1 = passed[0] === 'd1' ? [target.remote ? '--remote' : '--local'] : []
  const result = spawnSync('npx', ['wrangler', ...passed, ...targetArgs(target), ...d1], {
    stdio: 'inherit',
  })
  return result.status ?? 1
}

/**
 * Checks a target's settings, and with a terminal (and without `check`), offers fixes.
 *
 * @param {import('./cli.js').Target} target
 * @param {{ settings?: string, check?: boolean }} options
 * @returns {Promise<number>} The exit code.
 */
async function checkEnv(target, { settings = 'src/settings.js', check = false }) {
  const cwd = process.cwd()
  /** @type {any} */
  const module = await import(pathToFileURL(resolve(cwd, settings)).href)
  /** @type {Record<string, z.ZodType>} */
  const fields = { ...baseConfig, ...(module.settings ?? module.default) }

  const interactive = !check && Boolean(process.stdin.isTTY)
  prompts.log.info(`Settings for ${describeTarget(target)}`)

  const vars = /** @type {Record<string, unknown>} */ (target.wrangler.vars ?? {})
  /** @type {string[]} */
  const required = target.wrangler.secrets?.required ?? []
  const devVarsPath = join(cwd, '.dev.vars')

  // Which secrets are set, and their values when they can be read (locally).
  /** @type {Record<string, string>} */
  let local = {}
  /** @type {Set<string> | null} */
  let deployed = null
  if (target.remote) {
    try {
      const listed = JSON.parse(
        wrangler(['secret', 'list', ...targetArgs(target), '--format', 'json']),
      )
      deployed = new Set(listed.map((/** @type {{ name: string }} */ secret) => secret.name))
    } catch {
      prompts.log.warn(
        "Couldn't list deployed secrets (run `npx wrangler login`?), so they aren't checked.",
      )
    }
  } else {
    local = readDevVars(devVarsPath)
  }

  /** @type {string[]} */
  const problems = []
  /** @type {string[]} */
  const missingSecrets = []

  // Vars and readable secrets against the Zod fields. Deployed secrets can't be read, so
  // their fields are left out and only whether they're set is checked.
  const unreadable = target.remote ? target.secrets : []
  const schema = z.looseObject(
    Object.fromEntries(Object.entries(fields).filter(([name]) => !unreadable.includes(name))),
  )
  const values = Object.fromEntries(
    Object.entries({ ...vars, ...local }).filter(([, value]) => value !== ''),
  )
  const parsed = schema.safeParse(values)
  /** @type {Map<string, string>} */
  const invalid = new Map()
  for (const issue of parsed.success ? [] : parsed.error.issues) {
    invalid.set(String(issue.path[0]), issue.message)
  }

  /** @type {string[]} */
  const lines = []
  for (const [name, field] of Object.entries(fields)) {
    const about = field.description ? `\n  ${field.description}` : ''
    const isSecret = target.secrets.includes(name)
    if (isSecret) {
      const set = target.remote ? (deployed ? deployed.has(name) : true) : name in local
      if (!set) {
        // Missing matters when this target requires it, or the app can't run without it.
        if (required.includes(name) || !field.safeParse(undefined).success) {
          missingSecrets.push(name)
          problems.push(`${name}: secret not set`)
          lines.push(`✖ ${name}: secret not set${about}`)
        } else {
          lines.push(`· ${name}: not set`)
        }
        continue
      }
    }
    if (invalid.has(name)) {
      problems.push(`${name}: ${invalid.get(name)}`)
      lines.push(`✖ ${name}: ${invalid.get(name)}${about}`)
    } else if (target.remote && !isSecret && isPlaceholder(vars[name])) {
      problems.push(`${name}: still an example value`)
      lines.push(`✖ ${name}: still the example value ${vars[name]}${about}`)
    } else if (isSecret || name in local) {
      // Never print a secret, or anything from .dev.vars.
      const where = name in local ? 'set in .dev.vars' : 'set (secret)'
      lines.push(`✔ ${name}: ${target.remote && !deployed ? 'secret, not checked' : where}`)
    } else if (name in values) {
      lines.push(`✔ ${name}: ${String(values[name])}`)
    } else {
      lines.push(`· ${name}: not set`)
    }
  }
  for (const name of target.secrets.filter((name) => name in vars)) {
    problems.push(`${name} is a secret, but it's in ${target.config}'s vars`)
    lines.push(
      `✖ ${name} is a secret, but it's in ${target.config}'s vars, which may be committed. Move it to a secret.`,
    )
  }
  for (const problem of bindingProblems(target)) {
    problems.push(problem)
    lines.push(`✖ ${problem}`)
  }
  prompts.log.message(lines.join('\n'))

  if (!interactive) {
    prompts.log.info(
      problems.length ? `${problems.length} problem(s) to fix.` : 'No problems found.',
    )
    return problems.length ? 1 : 0
  }

  // Offer to set missing secrets. Vars live in the Wrangler config, which keeps its comments,
  // so problems there are listed for you to edit.
  for (const name of missingSecrets) {
    const choice = await prompts.select({
      message: `Set ${name} for ${target.label}?`,
      options: [
        { value: 'generate', label: 'Generate a random value (32 bytes, base64)' },
        { value: 'type', label: 'Type a value' },
        { value: 'skip', label: 'Skip' },
      ],
    })
    if (prompts.isCancel(choice) || choice === 'skip') continue
    /** @type {string | symbol} */
    let value = randomBytes(32).toString('base64')
    if (choice === 'type') {
      value = await prompts.password({
        message: name,
        validate: (input) => {
          const result = fields[name]?.safeParse(input)
          return !result || result.success ? undefined : result.error.issues[0]?.message
        },
      })
      if (prompts.isCancel(value)) continue
    }
    if (target.remote) {
      wrangler(['secret', 'put', name, ...targetArgs(target)], { input: String(value) })
      prompts.log.success(`Set ${name} on ${target.worker}`)
    } else {
      appendFileSync(
        devVarsPath,
        `${existsSync(devVarsPath) ? '\n' : ''}${name}=${String(value)}\n`,
      )
      prompts.log.success(`Added ${name} to .dev.vars`)
    }
  }
  const toEdit = problems.filter((problem) => !problem.endsWith('secret not set'))
  if (toEdit.length) {
    prompts.note(
      toEdit.join('\n'),
      `Edit ${target.env ? `env.${target.env}` : 'the top level'} of ${target.config}`,
    )
  }
  prompts.outro(problems.length ? 'Run it again to confirm.' : 'All set.')
  return 0
}
