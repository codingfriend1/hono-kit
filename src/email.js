/**
 * @typedef {object} Email
 * @property {string} to
 * @property {string} subject
 * @property {string} text
 * @property {string} [html]
 */

/**
 * Sends one email through Cloudflare Email Service (the `EMAIL` binding).
 * Locally, `wrangler dev` logs the email instead of sending it.
 *
 * @param {Record<string, any>} env
 * @param {Email} email
 * @param {{ from: string, name?: string, binding?: string }} sender
 */
export async function sendEmail(env, email, { from, name, binding = 'EMAIL' }) {
  await env[binding].send({ from: name ? { email: from, name } : from, ...email })
}
