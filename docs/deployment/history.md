# History

The history of an account ([decision 0018](../decisions/0018-sync-the-history-entry-by-entry.md)) lives in the table `history_entry` of [`migrations/0002_history.sql`](../../migrations/0002_history.sql), one row per calculation of a user, or per deletion mark, under the key of the user and the identifier the browser made. The routes of [`worker/history/`](../../worker/history/answer.ts) answer the user of the session cookie only, with `Cache-Control: no-store`, and a request without a session gets a 401 status:

| Route                               | Answer                                                                                                                                                                                                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/history?since=<stamp>`    | The changes stamped after `since`, oldest first, the deletion marks included, and the stamp to send next time. Without a stamp, or with one older than 30 days, the whole history, marked `isFullHistory`, since the browser may have missed marks purged since   |
| `POST /api/history`                 | Receives `{ changes }`, at most 100 entries or marks in 1 MiB, sent as JSON, which no form of another site can send. A change that does not read, checked as the local storage checks its entries, is left out; the answer says how many were kept: `{ written }` |
| `GET /api/history/export?tz=<zone>` | The history as `historique-calculatrice.csv`, to save, since the Content-Security-Policy refuses a `blob:` download (R10)                                                                                                                                         |

The server stamps each change on reception, one millisecond after the last stamp of the user when its clock says less, so that the stamps of a user grow in the order the database writes them: a browser that asks for the changes since the last stamp it received misses none, whatever the clocks of the devices. A change replaces the whole entry, the date of its calculation kept: the last change received wins. **A change made offline and sent late therefore wins over a newer change made on another device meanwhile**, as decision 0018 accepts: nothing is lost, since the entry stays, with the note or the pin of the device that sent last. In the same way, a note or a pin received after a deletion brings the entry back. Each `POST` purges the deletion marks of the user stamped more than 30 days before, through an index of the marks alone, and deleting an account deletes its history at once.

The export writes one line per shown calculation, newest first: its date in the time zone the browser gives (`tz`, UTC without one), as `2026-12-09 14:32`, the calculation as the screen writes it, the result as « Copier » writes it, so that a spreadsheet reads it as a number (Q45), the note, and « oui » or « non » for the pin. The fields are separated by semicolons, for a spreadsheet set in French, the file starts with the byte order mark of UTF-8, and a calculation or a note that a spreadsheet would run as a formula, starting with `=`, `+`, `-` or `@`, gets an apostrophe before it; the result never does (#300). There is no column of the author: the initial alone means nothing outside the app.

## Use of D1

Measured on a local D1 (`getPlatformProxy` of Wrangler), for a user with 500 entries; the session of Better Auth adds about 2 rows read to each request, and 1 row written once a day:

| Request                                  | Rows read           | Rows written                |
| ---------------------------------------- | ------------------- | --------------------------- |
| One change in a `POST`                   | 1                   | 2, or 3 for a deletion mark |
| The purge of a `POST`, no old mark       | 2                   | 0                           |
| `GET /api/history?since=` with n changes | 1 + n               | 0                           |
| The whole history, a first sync          | 1 per entry, plus 1 | 0                           |
| The export                               | 2 per entry         | 0                           |

A calculation made while signed in costs one `POST` and one `GET`: about 9 rows read and 2 written. The Workers Free plan allows 5 million rows read and 100,000 written a day: about 50,000 calculations a day for all users together, writes being the limit, and a first sync of a device with 500 entries reads about 500 rows. A row holds a few hundred bytes, so the 500 MB of a database of the Free plan keep about a million entries.
