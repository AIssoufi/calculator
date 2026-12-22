# Uptime monitor

GitHub runs few of the scheduled live checks, so [Better Stack Uptime](https://betterstack.com/uptime), on its free plan, watches the site between them, with three monitors ([#81](https://github.com/AIssoufi/calculator/issues/81), [#286](https://github.com/AIssoufi/calculator/issues/286)):

| Monitor               | Request                                                                   | Up when        |
| --------------------- | ------------------------------------------------------------------------- | -------------- |
| Calculatrice accueil  | `GET https://calculator.issoufi.fr/`                                      | it answers 2xx |
| Calculatrice manifest | `GET https://calculator.issoufi.fr/manifest.json`                         | it answers 2xx |
| Calculatrice sessions | `GET https://calculator.issoufi.fr/session/0000000000000000000000/status` | it answers 200 |

- each one checks every 3 minutes, from Europe, North America, Asia and Australia;
- it checks the status code only: the live check reads the title, the headers and the JSON;
- the sessions monitor cannot request the WebSocket of a session: Better Stack has no WebSocket monitor on its free plan, a plain `GET` gets the 426 of the Worker, and the Worker answers 101 to a WebSocket even when the Durable Object fails, since it tells the browser inside the WebSocket. It asks the [status of the sessions](worker.md) instead, which reaches the Durable Object of the session made of zeros: a 200 says that the sessions run, and any other status opens an incident, the 503 of a failed object or storage, or the 404 page if the route or `run_worker_first` lost it;
- each check of the sessions costs the Durable Objects one request and a few rows read, and writes nothing: 480 checks a day, under 2,000 requests even when the four regions ask at each one, of the 100,000 a day of the Workers Free plan;
- an incident e-mails the owner of the Better Stack account;
- the public status page, <https://issoufi-fr.betteruptime.com/>, shows the monitors and their history, next to the other site of the owner;
- the monitors live in the Better Stack account of the owner, not in this repository: a change of a path that they request, such as `manifest.json`, needs a change in its dashboard;
- the live check keeps the deeper checks: the hashed files of the page, the security headers, the 404 page and the deployment of `master`.
