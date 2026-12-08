# Écarts de CALC-114

Ticket : #114

## CALC-114-E1 · Étapes du propriétaire dans Cloudflare avant le merge

- Date : 2026-12-08 03:52
- Bloquant : oui
- Constat : le ticket veut un aperçu Worker Previews par pull request, et le nom du check run de Workers Builds « relevé sur le premier déploiement » ([#114](https://github.com/AIssoufi/calculator/issues/114), « Previews » et « Live check »). Les deux n'existent qu'une fois le dépôt connecté à Workers Builds, ce que seul le propriétaire peut faire dans le tableau de bord Cloudflare (« Owner steps: anything only the owner can do in the Cloudflare dashboard (Workers Builds, the domain, the D1 databases) is listed for the owner before the switch »). Le critère « A preview of the pull request answers at its own URL with the same headers » ne peut donc pas être vérifié avant cette étape.
- Choix provisoire : la pull request est prête et sans risque pour la production : l'app reste construite dans `build/`, que le projet Pages continue de servir jusqu'au déplacement du domaine. Les étapes, dans l'ordre, avec le retour arrière, sont dans [`docs/deployment.md`](../deployment.md#moving-from-cloudflare-pages). Le Worker s'appelle `calculator` ; le Live check lit le check run `Workers Builds: calculator`, au format relevé sur d'autres dépôts construits par Workers Builds, à confirmer sur le premier build de la pull request.
- Question : pouvez-vous faire l'étape 1 (connecter le dépôt à un Worker `calculator` avec les réglages de la section « Workers Builds ») et le dire à la session, pour qu'elle vérifie l'aperçu de la pull request et merge ? L'étape 4, déplacer le domaine de Pages vers le Worker après le merge, vous revient aussi.
- Réponse :
- Suivi :

## CALC-114-E2 · Bases D1 pas encore liées

- Date : 2026-12-08 03:52
- Bloquant : non
- Constat : le ticket veut les aperçus « bound to a separate D1 database `calculator-preview`, never the production one ». Aucune base D1 n'existe encore, aucun code de ce ticket ne lit D1, et une liaison exige l'identifiant (`database_id`) que donne la création de la base, faite par le propriétaire.
- Choix provisoire : `wrangler.jsonc` ne lie aucune base ; [`docs/deployment.md`](../deployment.md#workers-builds) dit que les aperçus lieront `calculator-preview` dans le bloc `previews`, jamais la base de production. La liaison vient avec T11a ([#116](https://github.com/AIssoufi/calculator/issues/116)), ou dans cette pull request si les identifiants arrivent avant le merge.
- Question : créez-vous les deux bases maintenant (`npx wrangler d1 create calculator`, puis `npx wrangler d1 create calculator-preview`, en donnant les deux `database_id`) pour que ce ticket les lie, ou les laisse-t-on à T11a ?
- Réponse : laisser les bases D1 à T11a (#116), qui est le premier à s'en servir. Adam les créera à ce moment-là.
- Suivi : Laissé à T11a ([#116](https://github.com/AIssoufi/calculator/issues/116)), qui lie les deux bases ; un commentaire de #116 le dit.

## CALC-114-E3 · Classe SQLite du Durable Object (R15) laissée à T10

- Date : 2026-12-08 03:52
- Bloquant : non
- Constat : le ticket cite R15 (« classe SQLite ») parmi les entrées qu'il traite, mais T10 ([#115](https://github.com/AIssoufi/calculator/issues/115)) déclare le Durable Object des sessions « in `new_sqlite_classes` » et traite R15 lui aussi. Déclarer la classe ici la nommerait avant que T10 en écrive le code, et une migration de Durable Object ne se retire pas : il faudrait une migration de renommage ou de suppression.
- Choix provisoire : ce ticket ne déclare aucun Durable Object. T10 ajoute la classe et sa migration `new_sqlite_classes` ; chaque aperçu aura alors son propre espace de Durable Objects, ce que Worker Previews fait sans réglage. L'alerte de quota de R15 se pose dans le tableau de bord avec T10.
- Question : d'accord pour laisser la classe et sa migration à T10 ?
- Réponse : d'accord, la classe et sa migration vont avec T10.
- Suivi : Aucun : T10 ([#115](https://github.com/AIssoufi/calculator/issues/115)) déclare la classe et sa migration.

## CALC-114-E4 · `/compte` hors de `run_worker_first` jusqu'à T11a (J12)

- Date : 2026-12-08 03:52
- Bloquant : non
- Constat : le ticket liste J12 (« `run_worker_first` list ») parmi ses entrées, mais sa portée ne nomme que « `/api/*`, `/session/*` and `/s/*` ». J12, dans [`ECARTS.md`](../design/refonte-neon/ECARTS.md), ajoute `/compte` à `run_worker_first` avec Mon compte, au ticket T11a.
- Choix provisoire : seuls les trois chemins de la portée passent par le Worker ; `/compte` répond la page 404 jusqu'à T11a, qui l'ajoutera à `run_worker_first` dans `wrangler.jsonc` et à `APP_ROUTE_PATTERNS` dans `worker/constants.ts`, une ligne chacun.
- Question : garder `/compte` pour T11a, ou l'ajouter dès maintenant (la calculatrice s'afficherait alors à `/compte`, sans lien qui y mène) ?
- Réponse : garder `/compte` pour T11a.
- Suivi : Aucun : T11a ([#116](https://github.com/AIssoufi/calculator/issues/116)) ajoute `/compte` à `run_worker_first`.

## CALC-114-E5 · Réponses du Worker avant l'API et les sessions

- Date : 2026-12-08 03:52
- Bloquant : non
- Constat : ni le ticket ni 0015 ne disent ce que le Worker répond, avant T10 et T11a, à `/api/…`, à `/session/…` et à `/s/<id>`, ni ce qu'une navigation reçoit quand même la page 503 ne peut être lue.
- Choix provisoire : `/api/…` et `/session/…` reçoivent la page 404, avec le statut 404 ; `/s/<id>` ouvre la calculatrice seule, avec le statut 200, comme 0015 le demande, mais aucune adresse n'y mène encore ; si la page 503 échoue elle aussi, une navigation reçoit le texte brut « Service indisponible », le titre de la page, avec le statut 503.
- Question : ces réponses vous conviennent-elles d'ici T10 et T11a, et le texte « Service indisponible » en secours ?
- Réponse : ces réponses conviennent d'ici T10 et T11a, et « Service indisponible » en secours.
- Suivi : Aucun : le choix provisoire reste jusqu'à T10 et T11a.
