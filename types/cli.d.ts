import * as prompts from '@clack/prompts';
export type Target = {
    /**
     * The Wrangler config file, such as `wrangler.private.jsonc`.
     */
    config: string;
    /**
     * The Wrangler environment, or undefined for local.
     */
    env: string | undefined;
    /**
     * Whether it acts on deployed resources (any named environment).
     */
    remote: boolean;
    /**
     * The Worker's name in that environment.
     */
    worker: string;
    /**
     * Such as `production (wrangler.private.jsonc)`.
     */
    label: string;
    /**
     * Names of secrets in any environment of this config file
     * (`secrets.required`), so a secret is known as one even where it isn't required.
     */
    secrets: string[];
    /**
     * The resolved Wrangler config for that environment.
     */
    wrangler: any;
};
/**
 * Wrangler config files in the folder, the committed example first.
 *
 * @param {string} [cwd]
 */
export declare const configFiles: (cwd?: string) => string[];
/**
 * Every target the project's Wrangler configs offer.
 *
 * @param {string} [cwd]
 * @returns {Promise<Target[]>}
 */
export declare function listTargets(cwd?: string): Promise<Target[]>;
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
export declare function chooseTarget({ env, config, filter, question, cwd }?: {
    env?: string;
    config?: string;
    filter?: (target: Target) => boolean;
    question?: string;
    cwd?: string;
}): Promise<Target>;
/**
 * One line naming the target, its Worker, and its databases, printed before a script acts.
 *
 * @param {Target} target
 */
export declare function describeTarget(target: Target): string;
/**
 * Before changing a deployed target: prints what it is and asks to type the Worker's name.
 * Local targets and `yes` (for CI) skip the question. Exits when the answer doesn't match.
 *
 * @param {Target} target
 * @param {{ action: string, yes?: boolean }} options `action` says what will happen, such as
 *   `Make you@example.com an admin`.
 */
export declare function confirmTarget(target: Target, { action, yes }: {
    action: string;
    yes?: boolean;
}): Promise<void>;
/**
 * Wrangler arguments that point a command at the target, such as
 * `['--config', 'wrangler.jsonc', '--env', 'production']`.
 *
 * @param {Target} target
 */
export declare const targetArgs: (target: Target) => string[];
/**
 * Runs Wrangler from the project's node_modules.
 *
 * @param {string[]} args
 * @param {{ input?: string, cwd?: string }} [options]
 */
export declare function wrangler(args: string[], { input, cwd }?: {
    input?: string;
    cwd?: string;
}): string;
/**
 * Values in a `.dev.vars` file (`NAME=value` lines, `#` comments, optional quotes).
 *
 * @param {string} path
 * @returns {Record<string, string>}
 */
export declare function readDevVars(path: string): Record<string, string>;
/**
 * Problems in the target's bindings: example ids left in a deployed config.
 *
 * @param {Target} target
 * @returns {string[]}
 */
export declare function bindingProblems(target: Target): string[];
/**
 * Whether a value looks like an example left in a config, such as `api.example.com` or an
 * all-zero database id.
 *
 * @param {unknown} value
 */
export declare const isPlaceholder: (value: unknown) => boolean;
export { prompts };
