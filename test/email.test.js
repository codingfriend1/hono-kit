import { expect, it, vi } from 'vitest'
import { sendEmail } from '../src/email.js'

it('prints emails to the terminal in development', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  /** @type {any[]} */
  const sent = []
  const env = {
    ENVIRONMENT: 'development',
    EMAIL: { send: async (/** @type {any} */ m) => void sent.push(m) },
  }
  await sendEmail(
    env,
    { to: 'a@example.com', subject: 'Code', text: 'Your code is 123456' },
    { from: 'x@example.com' },
  )
  expect(sent).toHaveLength(1)
  expect(log.mock.calls[0][0]).toContain('Your code is 123456')

  log.mockClear()
  await sendEmail({ ...env, ENVIRONMENT: 'production' }, sent[0], { from: 'x@example.com' })
  expect(log).not.toHaveBeenCalled()
  log.mockRestore()
})
