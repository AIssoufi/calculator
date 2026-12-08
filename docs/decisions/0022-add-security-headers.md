# 0022. Send the security headers from `public/_headers`

- Date: 2026-10-23
- Status: Accepted
- Revised: 2026-12-08, by CALC-113 (#113): the error pages of the neon redesign load their styles from a stylesheet of the site, so the policy allows no inline style, by hash or otherwise

## Context

The site sent no Content-Security-Policy, no HSTS and no frame protection, which the Lighthouse audits `csp-xss`, `clickjacking-mitigation` and `has-hsts` reported (#46). The calculator is static and holds no user data, so this is hardening, not the fix of a known attack.

## Decision

`public/_headers`, which Cloudflare reads from the build, sends these headers on every response, the error pages included. Cloudflare Pages read it until 2026-12-08; since then, the Worker of [0015](0015-host-the-app-and-its-server-on-one-cloudflare-worker.md) serves the site, and Cloudflare applies the file to its static assets, while its code sends the same headers from `worker/constants.ts`:

- a Content-Security-Policy: `default-src 'self'`, `base-uri 'none'`, `form-action 'none'`, `frame-ancestors 'none'` and `require-trusted-types-for 'script'`. Until the revision, a `style-src` also allowed the inline style of the former `404.html` by its hash; the error pages now load their stylesheet, built by Vite from the tokens, like the app;
- `Strict-Transport-Security: max-age=31536000`, without `preload`, a decision that belongs to the whole `issoufi.fr` domain;
- a `Permissions-Policy` that turns off the camera, the microphone and the geolocation.

`e2e/headers.spec.ts` reads `_headers` from the build, checks the directives, checks that the error pages hold no inline style, and serves the calculator and the error pages in Chromium, where any console error or `securitypolicyviolation` event fails the test.

## Alternatives considered

- A `<meta>` policy in `index.html`: a `<meta>` policy cannot carry `frame-ancestors`, and it would not cover the other headers.
- `'unsafe-inline'` in `style-src`: it would allow every inline style to keep one. The hash allowed exactly that block, until the error pages moved their styles to a stylesheet. React sets its custom properties, such as `--result-width`, through the CSSOM, which `style-src` does not govern, so the app itself needs no exception.
- Cloudflare transform rules: they would keep the headers outside the repository, away from the review and the tests.

## Consequences

- An inline style in a page breaks under the policy, and the test fails: every style goes in a stylesheet.
- Until the Worker, `vite preview` did not apply `_headers`, so the test read the file and set the headers itself. `pnpm preview` now runs the Worker in workerd, which applies the file to the static assets: the test reads the file and checks that the preview sends what it says. Only the [Live check](0023-add-live-check.md) reads a header in production.
- Trusted Types forbid writing a string into the page as HTML or code, so a future dependency that does so needs a policy.
