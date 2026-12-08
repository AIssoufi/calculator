/**
 * A script URL made by a Trusted Types policy, which a page whose Content-Security-Policy requires
 * Trusted Types must give to `register` instead of a string. The DOM types of TypeScript do not
 * know Trusted Types, so this type only stands for the value.
 */
export interface TrustedScriptURL {
  /** The URL, as `toString` gives it. */
  toString: () => string;
}

/** The rules of a policy that only makes script URLs. */
export interface ScriptUrlPolicyRules {
  /** Checks a URL and gives it back, or throws to refuse it. */
  createScriptURL: (input: string) => string;
}

/** A Trusted Types policy that only makes script URLs. */
export interface ScriptUrlPolicy {
  /** Gives the script URL of a URL that the rules of the policy accept. */
  createScriptURL: (input: string) => TrustedScriptURL;
}

/** `window.trustedTypes`, as far as the app uses it: it creates one policy. */
export interface TrustedTypePolicyFactory {
  /** Creates a policy with its name and its rules. */
  createPolicy: (name: string, rules: ScriptUrlPolicyRules) => ScriptUrlPolicy;
}

/**
 * The service workers of the browser, as far as the app uses them: it registers one, with a URL or
 * a script URL of Trusted Types.
 */
export interface ServiceWorkerRegistrar {
  /**
   * Registers the worker of a script and gives its registration. Written as a method, so that
   * `navigator.serviceWorker`, whose DOM type takes a string or a `URL`, fits it.
   */
  register(scriptUrl: string | TrustedScriptURL): Promise<unknown>;
}

/**
 * The navigator of the browser, as far as the app uses it, to read its service workers. Firefox
 * throws a `SecurityError` from that getter where the site may not store data.
 */
export interface ServiceWorkerNavigator {
  /**
   * The service workers of the browser, `navigator.serviceWorker`: missing where the page may not
   * register one, such as over plain HTTP.
   */
  readonly serviceWorker?: ServiceWorkerRegistrar;
}

declare global {
  interface Window {
    /** The Trusted Types API, missing from the browsers that do not support it. */
    trustedTypes?: TrustedTypePolicyFactory;
  }
}
