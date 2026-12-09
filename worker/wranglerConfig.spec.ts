import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

/** The variables that the configuration gives a Worker, by name. */
type Vars = Record<string, unknown>;

/** The part of `wrangler.jsonc` that these tests read. */
interface WranglerConfig {
  /** The variables of the production Worker. */
  vars?: Vars;
  /** The settings of every Worker Preview, which inherit none of the variables above. */
  previews?: { vars?: Vars };
}

/** The configuration of the Worker, at the root of the repository. */
const CONFIG_PATH = join(import.meta.dirname, '../wrangler.jsonc');

/**
 * The secrets of the Worker (docs/deployment.md, « Accounts »), which the owner sets with
 * `wrangler secret put` and `wrangler preview base-config secret put`. Cloudflare refuses a name
 * given both as a secret and as a variable, so none of them may be a variable.
 */
const SECRET_NAMES = [
  'BETTER_AUTH_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GITHUB_CLIENT_ID',
  'GITHUB_CLIENT_SECRET'
];

/**
 * Reads `wrangler.jsonc` with the parser of TypeScript, which accepts its comments.
 *
 * @returns The configuration.
 */
const readConfig = (): WranglerConfig => {
  const { config, error } = ts.parseConfigFileTextToJson(
    CONFIG_PATH,
    readFileSync(CONFIG_PATH, 'utf8')
  );

  if (error) {
    throw new Error(`wrangler.jsonc does not parse: ${String(error.messageText)}`);
  }

  return config as WranglerConfig;
};

const { vars: productionVars = {}, previews: { vars: previewVars = {} } = {} } = readConfig();

describe('wrangler.jsonc', () => {
  it('gives none of the secrets of the Worker as a variable, in production or in the previews', () => {
    const names = [...Object.keys(productionVars), ...Object.keys(previewVars)];

    expect(names.filter(name => SECRET_NAMES.includes(name))).toEqual([]);
  });
});
