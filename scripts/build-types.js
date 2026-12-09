// Generates types/ from the JSDoc in src/, plus the hand-written .d.ts files.
import { execSync } from 'node:child_process'
import { cpSync, globSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

rmSync('types', { recursive: true, force: true })
execSync('tsc -p tsconfig.types.json', { stdio: 'inherit' })
for (const file of globSync('src/**/*.d.ts')) cpSync(file, file.replace(/^src/, 'types'))

/** @param {string} file @param {string} reference */
const prepend = (file, reference) =>
  writeFileSync(file, `/// <reference path="${reference}" />\n${readFileSync(file, 'utf8')}`)

// Types c.var in every Hono app once the package is imported.
prepend('types/index.d.ts', './types.d.ts')
// Importing an adapter registers its database type for c.var.db.
for (const name of ['d1', 'neon']) prepend(`types/${name}.d.ts`, `./${name}.register.d.ts`)
