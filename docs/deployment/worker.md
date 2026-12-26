# The Worker

[`wrangler.jsonc`](../../wrangler.jsonc) declares the Worker. Its static assets are the files of the app, which Cloudflare serves before its code:

- a path that matches a file gets it, with the headers of [`public/_headers`](../../public/_headers): `/confidentialite`, the privacy policy, gets `confidentialite.html`, and `/confidentialite.html` redirects there; `/privacy`, the same policy in English, gets `privacy.html` in the same way;
- a path that matches no file gets the built `404.html` with a 404 status (`not_found_handling`), such as a chunk removed by a later deployment;
- only the paths of `run_worker_first` reach the code of the Worker: `/api/*`, `/session/*`, `/s/*`, `/` and `/compte`. A pattern matches the path alone, never the query.

The code of the Worker, in [`worker/`](../../worker/index.ts), answers those paths:

- `/`, the page of the app, gets `index.html` with the cache of the page. For a shared link whose calculation reads, it carries the title of the [preview of that link](#the-preview-of-a-shared-link); any other visit gets the page of the static assets as it is, its 304 included;
- `/s/<id>`, the invitation to a shared session, and `/compte`, « Mon compte », routes of the app that have no file, get `index.html` with a 200 status and the cache of the page;
- `/api/auth/*`, the accounts, gets the answer of Better Auth ([Accounts](accounts.md));
- `/api/history` and `/api/history/export`, the history of an account, get the changes of its history, receive those of a browser, and serve its CSV export ([History](history.md));
- `/session/<id>`, where a browser opens the WebSocket of a shared session, goes to the Durable Object of that session ([The shared sessions](shared-sessions.md)), whose answer goes as it is; a request that opens no WebSocket gets a 426 status, and one sent by a page of another site a 403 status. When the Durable Object cannot be reached, such as past a daily limit of the Workers Free plan, the Worker opens the WebSocket itself, only to tell the browser that the sessions are unavailable, and until when, then closes it: a browser reads nothing of a refused WebSocket but a failure;
- `/session/0000000000000000000000/status`, where the [uptime monitor](uptime-monitor.md) asks whether the sessions run, reads the storage of the Durable Object of that session, made of zeros, and writes nothing: a 200 status when it answers, a 503 status when the object or its storage fails, such as past a daily limit of the Workers Free plan, and a 405 status to any method but `GET` and `HEAD`. Its answers have no body and no cache. No browser opens that session: its WebSocket gets the 404 page, so its object never holds one ([#286](https://github.com/AIssoufi/calculator/issues/286));
- any other of its paths, such as a session identifier that is not one of 128 bits or the status of another session, gets the 404 page of the static assets, as any other path under `/api/`;
- a request that fails, when the API or the database fail, gets a 503 status: a navigation gets [`503.html`](../../503.html) at the address asked, so that « Réessayer » opens it again, and any other request the status alone.

Cloudflare applies `_headers` to the static assets only, never to a response of the code of the Worker. The Worker sets the same security headers on each response it produces, from [`worker/constants.ts`](../../worker/constants.ts), which [`e2e/headers.spec.ts`](../../e2e/headers.spec.ts) checks against `_headers`.

The solo calculator sends no request to the API, the sessions or the invitations: besides its page, `/`, which goes through the Worker for the preview of a shared link, it loads only static files, and a visitor who never signed in makes no request to `/api/*` ([decision 0015](../decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md#signed-in-state-without-a-request)). Each visit of `/` counts as a request of the Worker, where the static files are free ([CALC-221](https://github.com/AIssoufi/calculator/issues/221)).

## The preview of a shared link

The apps that show a card for a link run no JavaScript, so the Worker writes the title of a shared link into the page it serves ([`worker/linkPreview/`](../../worker/linkPreview/page.ts)). For `/?c=1250x12%25&n=TVA+facture+Dupont`:

- `og:title` and `twitter:title` give the calculation, `1 250 × 12 % = 150`, without the note;
- `og:url` names the link itself, written again as the app writes a link, since Facebook reads the tags of the page that `og:url` names;
- every other tag stays that of the site, the image, the description, the title of the page and the canonical link included, and so does every header, the Content-Security-Policy included.

A link without `c`, or whose calculation does not read, as the app reads it (too long, cut short, without a result), keeps the card of the site.

The preview keeps the image of the site: drawing the card of the calculation in the Worker costs more CPU than the 10 ms that the Workers Free plan gives a request, and the Worker stays on that plan ([CALC-219](https://github.com/AIssoufi/calculator/issues/219)).
