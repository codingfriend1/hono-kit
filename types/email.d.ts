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
 * When ENVIRONMENT is `development`, it also prints the email to the terminal,
 * so you can read sign-in codes and links without a real inbox.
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
