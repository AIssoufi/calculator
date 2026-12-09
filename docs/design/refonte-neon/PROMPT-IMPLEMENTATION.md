# Prompt pour l'agent maître : implémentation de la refonte néon

> **Note du 2026-12-09.** Sur décision d'Adam, un nouvel écart, compromis ou élément livré autrement que la maquette ne va plus dans `ECARTS.md`. Depuis le 2026-12-08, la session du ticket qui le trouve l'ouvre en issue GitHub avec le label `deviation`, sous-issue de son ticket ([tous les écarts](https://github.com/AIssoufi/calculator/issues?q=is%3Aissue+label%3Adeviation)), et le designer répond sur l'issue elle-même ; le guide est [`docs/deviations/README.md`](../../deviations/README.md). Personne n'écrit plus dans les fichiers `docs/deviations/<KEY>.md`, qui sont une archive, et personne n'ajoute plus de ligne « Réponse ». Cette note prime sur ce que la suite du prompt dit du journal (sections 1, 4 et 5). `ECARTS.md`, son journal et `REPONSES.md` restent l'historique de la refonte ; leurs dernières entrées ouvertes, J135 et J137 à J141 avec les questions Q70 à Q75, sont toutes décidées depuis le 2026-12-08. Le reste du prompt est gardé tel quel, comme trace de la refonte.

> À coller tel quel dans la session de l'agent maître, ouverte sur `master` à la racine du dépôt. Il fait suite à `PROMPT-AGENT.md` : le rapport d'écarts est écrit, le designer y a répondu.

---

Tu es l'agent maître du dépôt `AIssoufi/calculator`. Tu suis le fonctionnement décrit dans `docs/ai-workflow/` : tickets `CALC-<n>`, un worker par ticket dans son worktree, revues, merge par toi. Adam garde le dernier mot.

Ton rapport `docs/design/refonte-neon/ECARTS.md` a reçu ses réponses. Tu passes maintenant à l'implémentation.

## 1. Relis avant tout

Dans cet ordre, en entier, car plusieurs fichiers ont changé depuis ton rapport :

1. `docs/design/refonte-neon/REPONSES.md` : une décision pour chaque entrée de ton rapport. **Il prime sur tout le reste.**
2. `docs/design/refonte-neon/design-system/README.md`, `tokens.json`, `tokens.css`, `components.css` et chaque `components/<Composant>/README.md`. Cinq fiches sont nouvelles : Switch, Menu, Kbd, Sheet, SharedCard.
3. `docs/design/refonte-neon/README.md` et `navigation.md` : quatre écrans nouveaux (Tablet, Landscape, SignInLater, Icons).
4. Les captures `ecrans/` et les maquettes `maquettes-source/`, toutes refaites. Les captures ont maintenant la taille exacte de chaque écran, sans la barre de l'outil.
5. `effets/sparks.js` : il a maintenant `destroy()` et `setIntensity()`, et lit ses couleurs, durées et quantités dans les variables CSS.
6. `icones/` : favicon, icônes du manifeste, icône Apple.
7. Les décisions `docs/decisions/0015` à `0018`, révisées (ligne « Revised » en tête), et `0019`.

Ordre de priorité quand deux sources divergent : `REPONSES.md`, puis le README du design system, puis la fiche du composant, puis la maquette, puis la capture. Une divergence que tu découvres encore va au journal d'`ECARTS.md` avant d'être tranchée par toi.

## 2. Mets le rapport à jour

Dans `ECARTS.md`, marque chaque entrée comme « Décidé » avec un renvoi à `REPONSES.md`. Supprime de ton découpage ce que les réponses retirent (`tokens-extra.css`, Son, Vibration, T7 séparé). N'efface rien d'autre : le rapport reste l'historique.

## 3. Crée les tickets

Une issue par ticket, dans cet ordre, avec pour chacune le périmètre, les identifiants du rapport qu'elle traite (E, M, I, Q, R), ses dépendances et ses critères d'acceptation.

| Ticket | Contenu | Dépend de |
| --- | --- | --- |
| T1 Foundations | `tokens.css` copié tel quel dans `src/styles/`, styles de base, polices `woff2` servies par le site (graisses utilisées seulement, sous-ensemble avec U+202F, U+2212, `× ÷ ± … ’ « » ·` et les accents français), dossiers par fonctionnalité de 0019, couleurs du manifeste à `#05060d`, icônes de `icones/`, contrôle automatique qui refuse toute couleur ou taille écrite en dur hors `tokens.css` | rien |
| T2 Calculator | Écran (expression par un module pur `expression.ts` à côté du moteur, paliers de taille, erreur, chiffre fantôme), grille de 19 touches, AC et C avec les noms « AC, tout effacer » et « C, effacer la saisie », opérateur magenta jusqu'au =, formateur français maison sans `Intl` partagé avec le futur Worker, `role="status"` sur le seul résultat, en-tête sans les boutons des fonctions pas encore livrées, pied de page avec le seul lien GitHub, mises en page mobile, tablette, paysage et desktop, tests e2e adaptés | T1 |
| T3 Effects | Port TypeScript de `sparks.js` dans `src/features/effects`, déclenché par le listener middleware, huit recettes, deux canvas (`z-ambient`, `z-fx`), intensité, `prefers-reduced-motion` suivi en direct, aucune poussière ni boucle en Désactivés, découpe de la zone du résultat, `destroy()` au démontage, mesure sur mobile (60 images par seconde, sinon poussière à 30) | T2 |
| T4 Local history | Panneau desktop, feuille sous 960px, recherche insensible aux espaces et à `.`/`,`, épinglés, notes de 60 caractères, actions au survol, au focus et à la sélection, Tout effacer avec Annuler 5 s, 500 lignes au plus, identifiants et dates de 0018, raccourcis ignorés dans les champs | T2 |
| T5 Share by link | Paramètre `?c=` recalculé par le moteur à l'ouverture, texte « 1 250 × 12 % = 150 · TVA facture Dupont », carte PNG 1200 × 630 dessinée sur un canvas, téléchargement sans `blob:`, interrupteur de note masqué sans note, Shared sans squelette | T4 |
| T6 Settings and shortcuts | Réglage Effets seulement, raccourcis H, `?`, Ctrl C et ⌘C (sans sélection de texte), Échap et Retour arrière pour C puis AC, « Raccourcis clavier » qui ouvre Réglages défilé jusqu'à `#raccourcis` | T3, T4 |
| T8 Static error pages | 404 et 503 néon sans script, hash CSP du style, tests `not-found` adaptés, retrait de `bg.jpg` | T1 |
| T9 Move to one Worker | 0015 révisée, sans fonction nouvelle : assets statiques avec `not_found_handling = "404-page"`, `run_worker_first` pour `/api/*`, `/session/*` et `/s/*`, en-têtes de sécurité posés par le Worker sur ses propres réponses et vérifiés contre `_headers`, Worker Previews pour les pull requests, base D1 `calculator-preview` séparée, Live check sur le check run de Workers Builds, README et 0006 mis à jour | T8 |
| T10 Shared sessions | 0016 révisée : Durable Object, invitation avec le prénom de l'hôte, Join, curseurs à 10 mises à jour par seconde au plus lissés en `dur-cursor`, couleurs globales (hôte en `ink`), droits, reconnexion avec place gardée 60 s, calcul local pendant une coupure sans rien rejouer au retour, sept fins de session d'ErrorSession, annonces limitées aux résultats et erreurs, Playwright à deux contextes, code chargé à la demande, test du WebSocket dans Safari | T9 |
| T11a Accounts | 0017 révisée : Better Auth et D1, Google et GitHub, Facebook masqué, partie e-mail masquée, ni photo ni adresse IP gardées, indicateur local de connexion (aucune requête pour un visiteur jamais connecté), menu du compte, Mon compte, Privacy, retour à l'écran d'origine après la connexion (Join compris) | T9 ; applications des fournisseurs créées par Adam |
| T11b History sync | 0018 révisée : file d'attente, `GET` et `POST /api/history`, import à la première connexion, pastille dans l'en-tête de l'historique, colonne `settings`, `GET /api/history/export` pour le CSV, purge des marques de suppression de plus de 30 jours | T11a, T4 |
| T12 README | README cible publié à la racine, sections détaillées déplacées mot pour mot dans `docs/engine.md`, `docs/development.md`, `docs/deployment.md`, images remplacées par des captures de l'application réelle dans `docs/readme/` (et un GIF des particules si possible), mesures de `docs/evolution.md` refaites, images mortes retirées | tous |

Préviens Adam quand les tickets sont créés, puis lance T1.

## 4. Règles pour toi et chaque worker

* Toute valeur visuelle passe par une variable de `tokens.css`. Exceptions admises : 0, filets de 1px, focus de 2px, pourcentages. Une valeur absente des jetons se signale au journal, elle ne s'invente pas.
* Le moteur de calcul ne change pas : tous ses tests passent sans modification. L'expression et le format vivent à côté du moteur, jamais dedans. `engine.ts` reste sans DOM, React ni Redux.
* Pas de nouvelle dépendance d'exécution pour les effets.
* La Content-Security-Policy ne s'assouplit pas : rien ne se charge hors du site, aucun avatar externe, pas d'image en `blob:`, formulaires envoyés avec `fetch`. Seule exception accordée d'avance : `wss://calculator.issoufi.fr` dans `connect-src` si Safari refuse le WebSocket, notée au journal.
* Budget : script principal au plus 15 Ko gzip de plus qu'aujourd'hui (81 391 o), polices au plus 100 Ko, partage, réglages, sessions et comptes en `import()`. Chaque pull request donne la mesure.
* Accessibilité : vrais boutons, nom accessible qui commence par le libellé visible, focus visible, modales et feuilles sur le modèle WAI-ARIA dialog, menu du compte sur le modèle menu, canvas `aria-hidden`, contrastes du design system, contraste forcé et zoom à 200 % vérifiés, axe sans erreur sur chaque écran livré.
* Tests visuels à 390, 768, 1280 et 1520px : comparaison au pixel avec la capture seulement à sa largeur, contrôle de mise en page aux autres. Effets désactivés et aléatoire figé pendant ces tests, tolérance écrite dans le test.
* Code, commits et documentation du dépôt en anglais selon les conventions du README ; interface en français avec les textes exacts des maquettes et de `REPONSES.md`.
* Quand un ticket applique une décision de 0015 à 0019, sa pull request passe la décision de « Accepted » à une mention de l'implémentation, dans le style des décisions 0001 à 0014.
* Ne modifie rien dans `docs/design/refonte-neon/` sauf `ECARTS.md`, et le dossier `readme/` pour T12.

## 5. Le journal

Chaque écart découvert, chaque compromis et chaque élément livré autrement que la maquette va dans `ECARTS.md`, section « Journal de l'implémentation », avec la date, le ticket et l'identifiant concerné. Si un point demande une décision d'Adam ou du designer, ouvre une nouvelle question `Q20`, `Q21`… avec ta recommandation, et continue sur le reste sans attendre. Quand un ticket est fusionné, marque comme résolues les entrées qu'il traite avec le numéro de la pull request. Un écart non signalé est pire qu'un écart signalé.
