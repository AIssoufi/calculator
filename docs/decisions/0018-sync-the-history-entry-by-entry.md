# 0018. Sync the history entry by entry, last write wins

- Date: 2026-12-06
- Status: Accepted; implemented: the identifiers, the fields, the deletion marks and the cap of the local history by the pull requests of #110; the table, the routes and the CSV export of the server, the queue, the merge and the loop of the sync of the browser, their wiring, the import and the settings by the pull requests of #117
- Revised: 2026-12-06, after the gap report of the redesign: the settings synced beside the history, the CSV export from a route of the Worker, and the deletion marks purged after 30 days; 2026-12-08, by the pull request of #149, which adds the full value of a number taken from a result to the terms of the expression, in the same version of the format; 2026-12-08, by the pull request of #182, which adds the full value and the rounded mark of the result, and the rounded mark of each number, in the same version of the format; 2026-12-08, by the second pull request of #235, which adds the author of a calculation of a shared session, in the same version of the format

## Context

Without an account, the history lives in the browser. With one, it must follow the user across devices and keep working offline.

## Decision

- Every history entry gets an identifier made by the browser (`crypto.randomUUID()`), so an entry made offline keeps its identity once synced.
- An entry holds its expression, result, note, pinned flag, creation date, update date and, once deleted, a deletion date: a deletion is a mark, which syncs like any other change.
- A number of the expression taken from a result keeps, besides the text rounded to 12 significant digits that the screen shows, the full value the engine computed with, up to 17 significant digits, in an optional `fullValue`, so that a shared link gives back the same result. An entry without it, stored before, stays valid: the field is optional, and the version of the format stays 1, which every version of the app reads.
- The result keeps its full value too, in an optional `resultFullValue` when the screen rounds it, and whether the engine knew it to be rounded, in `isResultRounded`; a number of the expression the engine knew to be rounded carries `isRounded: true` (#182). « Réutiliser » and a shared link then compute as the keys typed in a row did. `isResultRounded` is written on every entry since #182: an entry without it, stored before, reads as it did, its numbers marked as its link read them then, in the same version 1 of the format. A deletion mark keeps none of these fields.
- A calculation of a shared session keeps who pressed `=`, in an optional `author` (#235): the `initial` of their first name, their `color` in the session, and `isSelf`, whether it was the person of the browser, whose row says « Vous » ([0016](0016-run-each-shared-session-in-a-durable-object.md)). It never keeps the first name of another participant, neither in the local storage nor on the server (écart #269): the screen shows the first names while the session lives, from the state of the session, and « Participant S » afterwards. A calculation made alone has no author, nor does a deletion mark. An author that does not read, such as an unknown color or more than one character as the initial, is left out and its calculation kept, in the same version 1 of the format.
- The browser keeps a queue of the changes it could not send and sends it when the network returns. It then asks for the changes made since its last sync.
- The server stamps the update date itself, so the clocks of the devices do not matter. On a conflict, the latest update of the entry wins.
- At the first sign-in, the browser offers to import its local entries; without the import, they stay local.
- The server stamps on reception: a change made offline and sent late wins over a newer change made elsewhere. This is accepted and written in `docs/` with the sync; nothing is lost, since the entry stays.
- Deletion marks older than 30 days are purged.
- The local history keeps at most 500 entries; the oldest unpinned entries go first.
- The settings (effects) sync through a `settings` column on the user ([0017](0017-accounts-with-better-auth-and-d1.md)), last write wins, when « Synchroniser aussi les réglages » is on.
- The CSV export is a route, `GET /api/history/export`, since the Content-Security-Policy refuses `blob:` downloads.

## Alternatives considered

- A CRDT library: entries are small and edited one at a time; merging fields brings nothing the user would see.
- Syncing the whole history as one document: one edit on two devices would lose the other.

## Consequences

- The sync is a pair of routes, `GET /api/history?since=` and `POST /api/history`, and one table, `history_entry` ([docs/deployment/history.md](../deployment/history.md)).
- D1 on the Workers Free plan allows 5 million rows read and 100,000 written a day: a calculation made while signed in reads about 9 rows and writes 2, measured in [docs/deployment/history.md](../deployment/history.md#use-of-d1).
