# Écarts de CALC-68

Ticket : #68

## CALC-68-E1 · Un service worker arrive malgré la réponse Q10 de la refonte

- Date : 2026-12-08 02:28
- Bloquant : non
- Constat : le ticket #68 (ouvert le 2026-10-25) demande un service worker qui met l'app en cache pour l'ouvrir hors ligne. La réponse Q10 du designer à la refonte néon (2026-12-06, `docs/design/refonte-neon/REPONSES.md`, ligne Q10) dit « Pas de service worker dans cette refonte », et `docs/design/refonte-neon/ECARTS.md` (Q10) précise « jusqu'à une décision ». Ce ticket apporte cette décision : `docs/decisions/0026-open-the-app-offline-with-a-service-worker.md`.
- Choix provisoire : le service worker est livré avec le ticket, hors de la refonte : après une première visite, l'app installée et chaque onglet du site s'ouvrent et calculent sans réseau, un lien partagé compris ; un nouveau déploiement s'affiche à la visite suivante, sans rechargement ni message. Le retirer plus tard demande de déployer un `sw.js` qui efface ses caches et se désinscrit (décrit dans la décision 0026).
- Question : garder le service worker dès maintenant, ou le retirer jusqu'à la fin de la refonte ?
- Réponse : gardé, le service worker. La décision 0026 remplace la réponse Q10 : l'app installée qui s'ouvre sans réseau vaut plus que la règle d'attendre la fin de la refonte.
- Suivi : Aucun : le service worker reste ; la décision 0026 remplace la réponse Q10.

## CALC-68-E2 · Service worker écrit à la main plutôt qu'avec vite-plugin-pwa

- Date : 2026-12-08 02:28
- Bloquant : non
- Constat : le ticket propose « `vite-plugin-pwa` (`registerType: 'autoUpdate'`), or a hand-written worker if it stays a few tested lines ». Le plugin passe par Workbox, qui ajoute Babel, Rollup et Terser aux dépendances de développement ; son script d'enregistrement donne une chaîne à `register`, que la Content-Security-Policy du site refuse (Trusted Types) ; et son mode `autoUpdate` sert d'abord l'ancien `index.html` en cache, puis recharge la page sous les doigts du visiteur.
- Choix provisoire : un service worker écrit à la main, sans dépendance : un plugin Vite (`scripts/service-worker/`) écrit `build/sw.js` avec la liste des 28 fichiers du build que l'app charge ; la page vient du réseau d'abord, le cache répond hors ligne ; l'app l'enregistre par une politique Trusted Types (`src/features/offline/`). Environ 460 lignes de code avec leurs commentaires et 1 100 lignes de tests, bien au-delà des « few tested lines » du ticket.
- Question : garder ce service worker maison, ou passer à `vite-plugin-pwa`, avec un enregistrement fait par l'app et un rechargement après chaque déploiement ?
- Réponse : gardé, le service worker écrit à la main.
- Suivi : Aucun : le choix provisoire reste.

## CALC-68-E3 · Hors ligne, une adresse inconnue ouvre la calculatrice

- Date : 2026-12-08 02:28
- Bloquant : non
- Constat : en ligne, une adresse inconnue (`/nexiste-pas`) affiche la page 404 du site. Hors ligne, le service worker ne peut pas savoir si l'adresse existe, et le ticket ne dit pas quoi montrer.
- Choix provisoire : hors ligne, toute adresse du site ouvre la calculatrice en cache, y compris une adresse inconnue ; un lien partagé (`/?c=…`) s'ouvre donc aussi hors ligne. La page 404 et son image de fond ne sont pas mises en cache.
- Question : garder ce comportement, ou montrer hors ligne la page 404 pour une adresse qui n'est ni la racine ni un lien partagé ?
- Réponse : gardé : hors ligne, toute adresse du site ouvre la calculatrice.
- Suivi : Aucun : le choix provisoire reste.

## CALC-68-E4 · Plus d'audit PWA dans Lighthouse

- Date : 2026-12-08 02:28
- Bloquant : non
- Constat : le ticket demande des chiffres avant et après « (bundle size, Lighthouse PWA audit) ». Lighthouse a retiré sa catégorie PWA dans sa version 12 (mai 2024) ; `docs/evolution.md` mesure avec Lighthouse 12.8.2, qui n'a plus que performance, accessibilité, bonnes pratiques et SEO.
- Choix provisoire : l'étape de `docs/evolution.md` mesure à la place le rechargement sans réseau (échoue avant, charge et calcule après), les fichiers mis en cache et leur poids, la taille du script et de `sw.js`, et les quatre scores Lighthouse avant et après.
- Question : ces mesures suffisent-elles, ou faut-il un autre outil d'audit PWA (par exemple le panneau Application des outils de Chrome, capturé à la main) ?
- Réponse : ces mesures suffisent.
- Suivi : Aucun.
