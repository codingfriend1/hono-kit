/**
 * @typedef {object} Email
 * @property {string} to
 * @property {string} subject
 * @property {string} text
 * @property {string} [html]
 */

/**
 * Sends one email through Cloudflare Email Service (the `EMAIL` binding).
 * When ENVIRONMENT is `development`, it also prints the email to the terminal,
 * so you can read sign-in codes and links without a real inbox.
 *
 * @param {Record<string, any>} env
 * @param {Email} email
 * @param {{ from: string, name?: string, binding?: string }} sender
 */
export async function sendEmail(env, email, { from, name, binding = 'EMAIL' }) {
  if (env.ENVIRONMENT === 'development') {
    console.log(`\n📧 To: ${email.to}\n   Subject: ${email.subject}\n\n${email.text}\n`)
  }
  await env[binding].send({ from: name ? { email: from, name } : from, ...email })
}
