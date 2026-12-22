# Offline

Once a page of the site has loaded, the app opens and computes without a network, installed or in a tab, from [`src/features/offline/`](../../src/features/offline/) and [`scripts/service-worker/`](../../scripts/service-worker/) ([decision 0026](../decisions/0026-open-the-app-offline-with-a-service-worker.md)):

- The build writes a service worker, `sw.js`, at the root of the site, with the list of the files that the app loads: the page, the scripts and styles, the fonts, the icons and the manifest. The app loads the code that registers it once the page has loaded, a script of its own out of the main script, then registers it through the Trusted Types policy `service-worker`, which the Content-Security-Policy requires.
- The worker caches these files on its first visit. A page comes from the network first, so a new deployment shows on the next visit with no reload and no message; without a network, or when it has not answered within 3 seconds, the cached page answers every address of the site, a shared link and an unknown path included. The other files come from the cache.
- Each deployment brings a worker with another cache, which takes over at once and deletes the cache of the previous one. An open tab keeps its version until it reloads.
- A browser without service workers, or one that refuses them to the site or refuses this one, keeps the app working online, with a warning in the console for a refusal. So does a registration script that does not load, offline or after a deployment, silently, until the next visit. The dev server registers no worker.
