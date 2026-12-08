import { SCRIPT_URL_POLICY_NAME } from './constants';
import type { TrustedScriptURL, TrustedTypePolicyFactory } from './types';

/** Parameters of {@link createScriptUrl}. */
export interface CreateScriptUrlParams {
  /** The Trusted Types API of the browser; missing where the browser does not support it. */
  trustedTypes?: TrustedTypePolicyFactory;
  /** Absolute URL of the script. */
  scriptUrl: string;
}

/**
 * Gives the URL of a script as the browser accepts it in `register`: a script URL of Trusted Types
 * where the browser supports them, since the Content-Security-Policy of the site requires one, and
 * the string elsewhere. The policy accepts this URL only, so that it can make nothing else.
 *
 * @param params - The Trusted Types API and the URL.
 * @returns The script URL, or the string where Trusted Types do not exist.
 * @throws {TypeError} Where the browser refuses the policy.
 * @example
 * const scriptUrl = 'https://calculator.issoufi.fr/sw.js';
 *
 * createScriptUrl({ trustedTypes: window.trustedTypes, scriptUrl }); // a TrustedScriptURL
 */
export const createScriptUrl = ({
  trustedTypes,
  scriptUrl
}: CreateScriptUrlParams): string | TrustedScriptURL => {
  if (!trustedTypes) {
    return scriptUrl;
  }

  const policy = trustedTypes.createPolicy(SCRIPT_URL_POLICY_NAME, {
    createScriptURL: input => {
      if (input !== scriptUrl) {
        throw new TypeError(`The ${SCRIPT_URL_POLICY_NAME} policy only accepts ${scriptUrl}.`);
      }

      return input;
    }
  });

  return policy.createScriptURL(scriptUrl);
};
