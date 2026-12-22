# Link previews

[`index.html`](../../index.html) describes the site to the apps that show a card for a link: the Open Graph tags, `twitter:card` for the large image card of X, and a canonical link. Their texts are in French, as the interface, and their URLs name the production site, previews included.

The image of the card, [`public/og-image.png`](../../public/og-image.png), is a screenshot of the app at 1,200 × 630 after `1250 × 12 % =`. Take it again whenever the look of the app changes, from the live site once the change is deployed, or from a local build:

```bash
node scripts/og-image/capture-og-image.mjs https://calculator.issoufi.fr/
pnpm build && pnpm preview  # then, in another terminal:
node scripts/og-image/capture-og-image.mjs
```

The apps keep a card for days under the same URL: after a new image, ask them to read the page again, such as with the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/).

A shared link, `/?c=…`, keeps this image, but the Worker gives it its calculation as the title and its own address in `og:url` (see [Deployment](../deployment/worker.md#the-preview-of-a-shared-link)).
