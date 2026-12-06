# 0019. Organize the app by feature, drive side effects from Redux, self-host the fonts

- Date: 2026-12-06
- Status: Accepted

## Context

The redesign adds history, sharing, effects, settings, shared sessions and accounts to a one-screen app. The Content-Security-Policy of `public/_headers` loads everything from the site only (`default-src 'self'`), and the design system names three Google Fonts.

## Decision

- One folder per feature in `src/features/`: `calculator`, `history`, `share`, `effects`, `settings`, `session`, `account`, each with its slice, its components and its tests.
- Side effects listen to Redux actions with the listener middleware of Redux Toolkit: the particles, the saving of the history, the sync queue and the sending of keys in a session. A key pressed by another participant therefore plays the same effects as a local one.
- The particles run in one `<canvas>`, outside React rendering, ported from `docs/design/refonte-neon/effets/sparks.js`, with no new runtime dependency.
- `session` and `account` load on demand (`import()`), so the solo calculator downloads none of their code.
- Chakra Petch, Sora and JetBrains Mono are served from the site as `woff2` files, limited to the Latin subset and the weights the design system uses. No request goes to Google.
- The share image is drawn on a canvas and downloaded; it is never shown through a `blob:` URL, which `img-src 'self'` refuses.

## Consequences

- The Content-Security-Policy stays as strict as today; `connect-src`, which `default-src 'self'` covers, allows the WebSocket of a session on the same origin.
- The bundle size and Lighthouse figures of [`docs/evolution.md`](../evolution.md) are measured again after the redesign.
