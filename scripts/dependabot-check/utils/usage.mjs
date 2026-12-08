import { REPOSITORY_PATTERN, RUN_ID_PATTERN } from '../constants.mjs';

/**
 * @typedef {object} Usage
 * @property {string} repository - The repository, as `owner/repo`.
 * @property {string} token - The token that the requests send.
 * @property {string} [runId] - Id of the run to read as the last weekly run of its ecosystem.
 */

/**
 * Reads the argument and the environment of the check.
 *
 * @param {{ args: unknown[], env: Record<string, string | undefined> }} params - The arguments of
 * the command, and its environment: `GITHUB_TOKEN`, required, and `RUN_ID`, optional, blank
 * meaning none, as when a run started by hand leaves its input empty.
 * @returns {Usage | { error: string }} What the check needs, or what is wrong with it.
 * @example
 * parseUsage({ args: ['owner/repo'], env: { GITHUB_TOKEN: 'token', RUN_ID: '' } });
 * // { repository: 'owner/repo', token: 'token', runId: undefined }
 */
export const parseUsage = ({ args, env }) => {
  const [repository] = args;
  const isOneRepository = args.length === 1 && REPOSITORY_PATTERN.test(String(repository));

  if (!isOneRepository) {
    return { error: 'Give one repository, as owner/repo.' };
  }

  const token = env.GITHUB_TOKEN ?? '';
  const isTokenBlank = token.trim() === '';

  if (isTokenBlank) {
    return { error: 'Set GITHUB_TOKEN to a token that reads the Actions and writes the issues.' };
  }

  const runId = (env.RUN_ID ?? '').trim();
  const isRunIdInvalid = runId !== '' && !RUN_ID_PATTERN.test(runId);

  if (isRunIdInvalid) {
    return { error: 'Set RUN_ID to the id of a run of Dependabot Updates, digits only.' };
  }

  return { repository, token, runId: runId || undefined };
};
