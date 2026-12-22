# Sign-in services and secrets

## Sign-in services

Each service sends the user back to a callback URL of the site, registered with it. Sign-in works on the production domain and on one fixed preview alias, the Worker Preview of the branch `accounts`; the other previews test the app signed out ([decision 0017](../decisions/0017-accounts-with-better-auth-and-d1.md)).

| Service | App, in the account of the owner                                                  | Callback URLs                                                                                                                                |
| ------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Google  | one OAuth client « Calculatrice », Web application, scopes `openid email profile` | `https://calculator.issoufi.fr/api/auth/callback/google`<br>`https://accounts-calculator.issoufi-adam1.workers.dev/api/auth/callback/google` |
| GitHub  | OAuth app « Calculatrice »                                                        | `https://calculator.issoufi.fr/api/auth/callback/github`                                                                                     |
| GitHub  | OAuth app « Calculatrice (aperçu) »: a GitHub OAuth app takes one callback URL    | `https://accounts-calculator.issoufi-adam1.workers.dev/api/auth/callback/github`                                                             |

The Google client sits in the project `calculator-259323`, whose consent screen « Calculatrice » is external and in production, with `https://calculator.issoufi.fr/confidentialite` as its privacy policy: keep the privacy page at that path. It asks only for the basic scopes and shows no logo, so Google requires no verification.

To test sign-in on the alias, push the commit to test to the branch `accounts` (`git push --force origin HEAD:accounts`): its preview answers at `https://accounts-calculator.issoufi-adam1.workers.dev`.

## Secrets

The Worker reads five secrets, never written in the repository. A Worker Preview inherits none of the production Worker: the previews have their own, set once in the base configuration that each new preview copies.

| Secret                 | Value                                                                    |
| ---------------------- | ------------------------------------------------------------------------ |
| `BETTER_AUTH_SECRET`   | a long random value, `openssl rand -base64 32`, one per Worker           |
| `GOOGLE_CLIENT_ID`     | the id of the Google client                                              |
| `GOOGLE_CLIENT_SECRET` | its secret                                                               |
| `GITHUB_CLIENT_ID`     | the id of « Calculatrice », or of « Calculatrice (aperçu) » for previews |
| `GITHUB_CLIENT_SECRET` | its secret                                                               |

The ids of the clients are public, since each service shows its id in the address of its sign-in page, but they are secrets of the Worker all the same, set with the others: none of these names may become a variable of `wrangler.jsonc`, since Cloudflare refuses a name given both ways. [`worker/wranglerConfig.spec.ts`](../../worker/wranglerConfig.spec.ts) checks it.

```bash
npx wrangler secret put BETTER_AUTH_SECRET                    # production
npx wrangler preview base-config secret put BETTER_AUTH_SECRET  # every new preview
```

A Worker without `BETTER_AUTH_SECRET` or without its database, such as a preview created before the base configuration, keeps the accounts off: it serves the app, and answers `/api/auth/*` with a 503. A service without its id or its secret is left out of Better Auth, which then refuses to sign in with it.
