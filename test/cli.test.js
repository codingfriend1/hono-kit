import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { list } from '../src/index.js'
import { bindingProblems, isPlaceholder, readDevVars } from '../src/cli.js'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

describe('list', () => {
  it('splits, trims, and checks each item', () => {
    expect(list(z.email()).parse('a@b.co, c@d.co,')).toEqual(['a@b.co', 'c@d.co'])
    expect(list(z.email()).safeParse('a@b.co, nope').success).toBe(false)
    expect(list().parse('')).toEqual([])
  })
})

describe('cli helpers', () => {
  it('spots example values', () => {
    expect(isPlaceholder('https://api.example.com')).toBe(true)
    expect(isPlaceholder('no-reply@example.com')).toBe(true)
    expect(isPlaceholder('https://api.clearpursuits.com')).toBe(false)
  })

  it('reads .dev.vars', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kit-'))
    writeFileSync(join(dir, '.dev.vars'), '# comment\nA=1\nB = "two words"\n\nC=\'x=y\'\n')
    expect(readDevVars(join(dir, '.dev.vars'))).toEqual({ A: '1', B: 'two words', C: 'x=y' })
    expect(readDevVars(join(dir, 'missing'))).toEqual({})
  })

  it('flags example database ids on deployed targets only', () => {
    const wrangler = {
      d1_databases: [{ binding: 'DB', database_id: '00000000-0000-0000-0000-000000000000' }],
    }
    const target = {
      config: 'wrangler.jsonc',
      env: 'production',
      remote: true,
      worker: 'w',
      label: '',
      secrets: [],
      wrangler,
    }
    expect(bindingProblems(target)).toEqual([
      'D1 DB still has the example id 00000000-0000-0000-0000-000000000000',
    ])
    expect(bindingProblems({ ...target, env: undefined, remote: false })).toEqual([])
  })
})
