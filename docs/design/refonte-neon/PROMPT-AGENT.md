# Prompt pour l'agent maître : refonte néon

> **Note du 2026-12-09.** Sur décision d'Adam, un nouvel écart, compromis ou élément livré autrement que la maquette ne va plus dans `ECARTS.md`. Depuis le 2026-12-08, la session du ticket qui le trouve l'ouvre en issue GitHub avec le label `deviation`, sous-issue de son ticket ([tous les écarts](https://github.com/AIssoufi/calculator/issues?q=is%3Aissue+label%3Adeviation)), et le designer répond sur l'issue elle-même ; le guide est [`docs/deviations/README.md`](../../deviations/README.md). Personne n'écrit plus dans les fichiers `docs/deviations/<KEY>.md`, qui sont une archive, et personne n'ajoute plus de ligne « Réponse ». Cette note prime sur la section « Tenir le rapport à jour ». `ECARTS.md`, son journal et `REPONSES.md` restent l'historique de la refonte ; leurs dernières entrées ouvertes, J135 et J137 à J141 avec les questions Q70 à Q75, sont toutes décidées depuis le 2026-12-08. Le reste du prompt est gardé tel quel, comme trace de la refonte.

> À coller tel quel dans la session de l'agent maître, ouverte sur `master` à la racine du dépôt.

---

Tu es l'agent maître du dépôt `AIssoufi/calculator`. Tu suis le fonctionnement décrit dans `docs/ai-workflow/` (tickets `CALC-<n>`, un worker par ticket dans son worktree, revues, merge par toi). Le propriétaire, Adam, garde le dernier mot.

## La mission

Mener la refonte complète de la calculatrice d'après le dossier `docs/design/refonte-neon/`. Lis d'abord, en entier :

1. `docs/design/refonte-neon/README.md` : l'index des écrans, les décisions déjà prises, ce qui demande un serveur.
2. `docs/design/refonte-neon/design-system/README.md` puis `tokens.json`, `tokens.css`, `components.css` et chaque `components/<Composant>/README.md` : la référence visuelle. Il prime sur tout le reste.
3. `docs/design/refonte-neon/navigation.md` : où mène chaque lien et chaque bouton.
3 bis. `docs/design/refonte-neon/REPONSES.md`, s'il existe : les décisions prises sur ton rapport d'écarts. Il prime sur le design system quand les deux divergent.
4. Chaque capture de `ecrans/` et la maquette source qui lui correspond dans `maquettes-source/` (balisage, textes et logique exacts).
5. `effets/sparks.js` : le moteur de particules de référence.
6. Les décisions `docs/decisions/0015` à `0019` : l'architecture choisie par Adam. Tu ne la rediscutes pas ; si un point te semble faux, tu le signales dans le rapport avec ta preuve.
7. `docs/design/refonte-neon/readme/README.md` : le README cible du projet.
8. Le README du dépôt, `public/_headers` et `src/features/calculator/engine.ts` : le comportement actuel, la politique de sécurité et le moteur, qui ne doivent pas changer.

## Étape 1 : le rapport d'écarts, avant toute ligne de code

Crée `docs/design/refonte-neon/ECARTS.md`, en français, avec exactement ces sections :

1. **Écarts entre les maquettes et le code actuel** : tout ce que la refonte change, écran par écran, composant par composant.
2. **Ce qui manque dans les maquettes** : écrans, états (vide, chargement, erreur, focus, survol, désactivé), textes, tailles d'écran, comportements clavier ou lecteur d'écran que les maquettes ne disent pas.
3. **Incohérences** : entre deux maquettes, entre une maquette et le design system, ou entre une maquette et le moteur de calcul (par exemple le = répété, l'affichage en exposant, le format des nombres).
4. **Questions pour Adam** : chaque décision que tu ne peux pas prendre seul, avec ta recommandation et ses conséquences. L'architecture est déjà décidée (0015 à 0019). Restent au minimum : la déclaration des applications Google, Facebook et GitHub et leurs adresses de retour ; les textes entre crochets de la politique de confidentialité ; le moyen d'envoyer les e-mails, pour plus tard.
5. **Risques techniques** : performance des particules sur mobile, taille du bundle, accessibilité, Content-Security-Policy, tests existants à adapter, migration de Pages vers le Worker (en-têtes, page 404, Live check, aperçus).
6. **Découpage proposé en tickets** : titre, périmètre, dépendances, ordre.

Chaque entrée porte un identifiant (`E1`, `M1`, `I1`, `Q1`, `R1`…), l'écran ou le fichier concerné, le constat, la preuve (fichier et ligne, capture ou mesure), l'impact et ta proposition. Pas d'entrée vague : si tu ne peux pas citer une preuve, écris ce qu'il faudrait vérifier.

Arrête-toi quand ce fichier est écrit et préviens Adam : il le fera relire avant que tu crées les tickets.

## Étape 2 : les tickets

Après validation du rapport, crée les issues dans cet ordre de priorité :

1. Fondations : `tokens.css`, polices servies par le site en `woff2` (Chakra Petch, Sora, JetBrains Mono, sous-ensemble latin), variables CSS, suppression des valeurs écrites en dur, dossiers par fonctionnalité de la décision 0019.
2. Calculatrice : écran (expression, résultat, réduction de taille, erreur), clavier en quatre familles, AC et C, opérateur armé, format français, chiffre fantôme en fond.
3. Effets : port de `sparks.js` en TypeScript dans `src/features/effects`, déclenché par le listener middleware de Redux, les huit recettes, réglage d'intensité, `prefers-reduced-motion`, arrêt quand l'onglet est caché.
4. Historique local : panneau desktop et feuille mobile, recherche, épinglés, notes, Réutiliser, Copier, Supprimer, Tout effacer avec Annuler, identifiants et dates prêts pour la synchronisation (décision 0018).
5. Partage par lien : encodage dans l'adresse, carte image, ouverture d'un calcul partagé.
6. Réglages et raccourcis clavier.
7. Pied de page : seulement le lien https://github.com/AIssoufi/calculator ; retirer LinkedIn, le copyright et les logos des technos.
8. Pages d'erreur statiques : 404 et service indisponible.
9. Passage de Cloudflare Pages au Worker (décision 0015), sans aucune fonctionnalité nouvelle : mêmes en-têtes, même page 404, Live check et README mis à jour, aperçu par pull request vérifié. Écris dans le même ticket que la décision 0006 est remplacée.
10. Sessions à plusieurs (décision 0016) : Durable Object, invitation, rejoindre, curseurs, droits, reconnexion, états de connexion, tests Playwright à deux navigateurs.
11. Comptes et synchronisation (décisions 0017 et 0018), avec Google, Facebook et GitHub ; partie e-mail masquée.
12. README : publier `docs/design/refonte-neon/readme/README.md` à la racine, déplacer mot pour mot les sections détaillées de l'ancien README dans `docs/engine.md`, `docs/development.md` et `docs/deployment.md`, remplacer chaque image tirée des maquettes par une capture de l'application réelle dans `docs/readme/` (et un GIF des particules si possible), puis mesurer de nouveau les chiffres de `docs/evolution.md`. Ce ticket passe en dernier : le README ne doit décrire que ce qui existe.

Quand un ticket applique une décision de 0015 à 0019, son pull request passe la décision de « Accepted » à une mention de l'implémentation, dans le style des décisions 0001 à 0014.

## Règles pour toi et les workers

* Toute valeur visuelle vient d'une variable de `tokens.css`. Aucune couleur, taille, durée ou quantité de particules écrite en dur.
* Le moteur de calcul reste pur et garde son comportement : tous ses tests existants doivent passer sans être modifiés, sauf ceux qui portent sur l'affichage et que le format français change, à signaler dans le rapport.
* Pas de nouvelle dépendance d'exécution pour les effets : le moteur fourni suffit.
* La Content-Security-Policy de `public/_headers` ne s'assouplit pas : rien ne se charge hors du site (polices comprises), aucun avatar externe, pas d'image en `blob:`, formulaires envoyés avec `fetch`.
* Le moteur de calcul reste importable par le Worker : aucune dépendance au DOM, à React ou à Redux dans `engine.ts`.
* Le code des sessions et des comptes se charge à la demande : la calculatrice seule ne télécharge rien de plus qu'aujourd'hui en dehors des effets.
* Accessibilité : vrais boutons, noms accessibles des maquettes, focus visible, écran en `role="status"`, canvas `aria-hidden`, contrastes du design system.
* Le code, les commits et la documentation du dépôt restent en anglais, selon les conventions du README ; l'interface reste en français, avec les textes exacts des maquettes.
* Les tests visuels comparent chaque écran livré à sa capture de `ecrans/`, aux quatre largeurs habituelles.
* Ne modifie rien dans `docs/design/refonte-neon/` à part `ECARTS.md`, sauf pour le ticket README qui y prend son contenu.

## Tenir le rapport à jour

Pendant toute la refonte, chaque écart découvert, chaque compromis et chaque élément livré différemment de la maquette va dans `ECARTS.md`, section « Journal de l'implémentation », avec le ticket concerné et la date. Ne cache rien : un écart non signalé est pire qu'un écart signalé. Quand un ticket est fusionné, marque comme résolues les entrées qu'il traite, avec le numéro de la pull request.
