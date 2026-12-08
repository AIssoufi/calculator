import { SCRIPT_URL_POLICY_NAME } from './constants';
import type { ScriptUrlPolicyRules, TrustedTypePolicyFactory } from './types';
import { createScriptUrl } from './utils';

/** The worker of the production site. */
const SCRIPT_URL = 'https://calculator.issoufi.fr/sw.js';

/** A script URL of Trusted Types, as a fake policy makes it. */
class FakeTrustedScriptURL {
  constructor(private readonly url: string) {}

  toString() {
    return this.url;
  }
}

/** A fake `window.trustedTypes` that keeps the rules of the policies it creates. */
const createFakeTrustedTypes = () => {
  const createdPolicies: { name: string; rules: ScriptUrlPolicyRules }[] = [];
  const trustedTypes: TrustedTypePolicyFactory = {
    createPolicy: (name, rules) => {
      createdPolicies.push({ name, rules });

      return { createScriptURL: input => new FakeTrustedScriptURL(rules.createScriptURL(input)) };
    }
  };

  return { trustedTypes, createdPolicies };
};

describe('createScriptUrl', () => {
  it('gives the string where the browser has no Trusted Types', () => {
    expect(createScriptUrl({ scriptUrl: SCRIPT_URL })).toBe(SCRIPT_URL);
  });

  it('gives a script URL made by the service-worker policy where Trusted Types exist', () => {
    const { trustedTypes, createdPolicies } = createFakeTrustedTypes();

    const scriptUrl = createScriptUrl({ trustedTypes, scriptUrl: SCRIPT_URL });

    expect(scriptUrl).toBeInstanceOf(FakeTrustedScriptURL);
    expect(String(scriptUrl)).toBe(SCRIPT_URL);
    expect(createdPolicies.map(({ name }) => name)).toEqual([SCRIPT_URL_POLICY_NAME]);
  });

  it('makes a policy that refuses any other URL, even a close one', () => {
    const { trustedTypes, createdPolicies } = createFakeTrustedTypes();

    createScriptUrl({ trustedTypes, scriptUrl: SCRIPT_URL });

    const { rules } = createdPolicies[0];

    for (const otherUrl of ['https://evil.example/sw.js', `${SCRIPT_URL}?x=1`, '', 'sw.js']) {
      expect(() => rules.createScriptURL(otherUrl)).toThrow(TypeError);
    }
  });

  it('lets the error of a browser that refuses the policy through', () => {
    const trustedTypes: TrustedTypePolicyFactory = {
      createPolicy: () => {
        throw new TypeError('Policy "service-worker" disallowed.');
      }
    };

    expect(() => createScriptUrl({ trustedTypes, scriptUrl: SCRIPT_URL })).toThrow(TypeError);
  });
});
