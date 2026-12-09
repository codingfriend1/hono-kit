/**
 * @typedef {object} Email
 * @property {string} to
 * @property {string} subject
 * @property {string} text
 * @property {string} [html]
 */
export type Email = {
    to: string;
    subject: string;
    text: string;
    html?: string;
};
/**
 * Sends one email through Cloudflare Email Service (the `EMAIL` binding).
 * Locally, `wrangler dev` logs the email instead of sending it.
 *
 * @param {Record<string, any>} env
 * @param {Email} email
 * @param {{ from: string, name?: string, binding?: string }} sender
 */
export declare function sendEmail(env: Record<string, any>, email: Email, { from, name, binding }: {
    from: string;
    name?: string;
    binding?: string;
}): Promise<void>;
