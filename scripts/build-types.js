// Generates types/ from the JSDoc in src/, plus the hand-written .d.ts files.
import { execSync } from 'node:child_process'
import { cpSync, globSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

rmSync('types', { recursive: true, force: true })
execSync('tsc -p tsconfig.types.json', { stdio: 'inherit' })
for (const file of globSync('src/**/*.d.ts')) cpSync(file, file.replace(/^src/, 'types'))
for (const name of ['d1', 'neon']) {
  const file = `types/${name}.d.ts`
  writeFileSync(
    file,
    `/// <reference path="./${name}.register.d.ts" />\n${readFileSync(file, 'utf8')}`,
  )
}
