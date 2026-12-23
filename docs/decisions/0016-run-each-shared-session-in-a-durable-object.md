# 0016. Run each shared session in a Durable Object, with the same engine as the browser

- Date: 2026-12-06
- Status: Accepted; the Durable Object of a session, its rules and the protocol it shares with the browser are implemented by the pull request of #115, « Rejoindre » and the shared calculator by the pull request of #235, Inviter, the opening of a session from « Calculer à plusieurs » and the message `rename` by the pull request of #236; the cursors, the author of the last key, the initial on a key pressed by another and « Historique de la session » by the pull requests of #237
- Revised: 2026-12-06, after the gap report of the redesign: the calculator goes on alone while the connection is lost, each participant keeps the results in their history, the colors are global to the session, the host gives a first name in Inviter, and screen readers hear only the results and the errors; 2026-12-08, with the peek of a session before its entry (écart #248), then with the message `rename` (#236); 2026-12-09, with the cursors and the panel of the session (#237)

## Context

A shared session lets up to four people press the keys of one calculator and see each other's cursors. Every participant must see the same screen, and a key pressed by two people at once must not split the calculator into two states.

## Decision

- Each session is one Durable Object, named by a random identifier of at least 128 bits, which is also the secret of the invitation link.
- Before it takes a seat, a browser may look at the session: its first message on the WebSocket of the session is then `peek` rather than `hello`. The Durable Object answers `preview` with the participants, so that the page « Rejoindre » names the host and those already there, or `closed` with its reason, and closes the connection; a peek takes no seat and writes nothing, and the same connection can then say `hello`. A `peek` after `hello` closes the connection as an invalid message. Implemented by the pull request of #235.
- The Durable Object holds the only state of the calculator. A participant sends a key; the Durable Object applies it with `src/features/calculator/engine.ts`, the engine the browser uses alone, and sends the new state to every participant. Keys are applied in the order the Durable Object receives them.
- The browser lights the key and plays its particles at once, then shows the state the server sends back. A refused key (read-only participant, closed session) shakes and returns to rest.
- Cursors are relayed, never stored: at most 10 updates a second, only while the pointer moves over the calculator, in coordinates relative to the calculator so that screens of different sizes agree. Each cursor glides to its new place over `dur-cursor`, turns grey after `dur-away` (5 seconds) without a move (écart #291) and goes when its tab hides or its pointer leaves the calculator; where the screen has no hover, no cursor shows, and the key that another presses carries their initial (écart #290). The corner of the screen names who pressed the last key. Implemented by the pull requests of #237.
- Each participant has a random identifier kept in the browser: after a dropped connection, the participant rejoins with the same color and role. The Durable Object keeps the seat for 60 seconds; after that, the page « Vous avez été déconnecté de la session » offers to reopen the link.
- While the connection is down, the calculator becomes local: the participant keeps calculating on the device, and those results go to their own history. When the connection comes back, the screen takes the state the Durable Object sends; nothing typed during the outage is replayed, since keys replayed after the keys of others would give another result than the one shown.
- Colors are global to the session: the host in `ink`, guests in `peer-1` to `peer-3` in order of arrival. The host types a first name when creating the session (prefilled from the account).
- Once in the session, a participant may change their first name with `rename`: the Durable Object cleans it as in `hello`, gives it to their seat and sends the participants to everyone; the same name changes nothing, and an empty, too long or unreadable one closes the connection as an invalid message. The host does it from Inviter. Implemented by the pull request of #236.
- The Durable Object enforces the limits: four participants, the read-only role, the end of the session by the host. It validates every message against the shared message types and closes the connection on an invalid one.
- It uses the WebSocket Hibernation API, and an alarm closes a session after 30 minutes without a key or a cursor.
- When a calculation ends, the Durable Object sends a `result` event; each participant writes it to their own history, local or synced. The Durable Object writes no history: the « Historique de la session » panel shows the results received since the participant arrived, a time kept with their seat, so that a reload or a dropped connection keeps it. Implemented by the pull request of #237.
- Screen readers hear only results and errors, never the keys of others.

## Alternatives considered

- Peer-to-peer state merged on each browser (CRDT): heavy for one shared number, and the engine is not commutative: two orders of the same keys give two results.
- A relay that only forwards keys to the other browsers: each browser would compute on its own, and one missed message would split the screens.

## Consequences

- The engine runs unchanged on both sides, so a result can never differ between participants.
- On the Workers Free plan, Durable Objects allow 100,000 requests a day and count incoming WebSocket messages at 20 to 1. Cursor updates are the main cost, hence the limit of 10 a second while moving.
- Playwright tests a session with two browser contexts.
