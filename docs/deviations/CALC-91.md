# Écarts de CALC-91

Ticket : #91

## CALC-91-E1 · Numéros des cinq ADR du ticket : 0021 à 0025

- Date : 2026-12-08 02:17
- Bloquant : non
- Constat : le commentaire du ticket #91 (entrée J21 de `docs/design/refonte-neon/ECARTS.md`) déplace les ADR de Dependabot, des en-têtes de sécurité, du Live check, du formatage avant un commit et d'axe vers 0020-0024. Depuis, le 2026-12-08, CALC-22 (#165) a pris le numéro 0020 pour ESLint 10 (`docs/decisions/0020-lint-react-with-eslint-react-on-eslint-10.md`).
- Choix provisoire : les cinq ADR prennent 0021 à 0025, dans le même ordre (0021 Dependabot, 0022 en-têtes, 0023 Live check, 0024 hook pre-commit, 0025 axe), avec les liens de `docs/evolution.md`. Un renommage de fichiers suffit à changer de numéros.
- Question : garder 0021-0025, ou faut-il réserver d'autres numéros pour la refonte ?
- Réponse : gardés, 0021 à 0025.
- Suivi : Aucun : le choix provisoire reste.

## CALC-91-E2 · Phrases sur la CI corrigées ailleurs que dans le README et reviews.md

- Date : 2026-12-08 02:17
- Bloquant : non
- Constat : le ticket demande que le README et `docs/ai-workflow/reviews.md` nomment les tests smoke, d'en-têtes et d'accessibilité parmi les vérifications de la CI. Sur `master`, la description de la CI est passée du README à `docs/development.md`, et `reviews.md` est devenu `docs/ai-workflow/checks.md`. Le README actuel nomme déjà les tests end-to-end et axe dans son tableau « Quality on every pull request ». La CI exécute aussi aujourd'hui des comparaisons visuelles (`e2e/visual.spec.ts`).
- Choix provisoire : `docs/development.md` (commande `pnpm test:e2e`, étape 8 et phrase de ce qui fait échouer la CI), `docs/ai-workflow/checks.md` et `docs/ai-workflow/tooling.md` nomment les tests smoke, visuels, d'en-têtes de sécurité et d'accessibilité dans Chromium, et l'audit des dépendances. L'étape de `.github/workflows/ci.yml` s'appelle « Run the end-to-end tests in Chromium » au lieu de « Run the smoke tests in Chromium ». Le README n'est pas modifié.
- Question : ces fichiers sont-ils les bons, ou le README doit-il lui aussi décrire les étapes de la CI ?
- Réponse : ces fichiers sont les bons ; le README ne décrit pas les étapes de la CI.
- Suivi : Aucun : le choix provisoire reste.

## CALC-91-E3 · « Current state » mesuré sur un build découpé en plusieurs scripts

- Date : 2026-12-08 02:17
- Bloquant : non
- Constat : la méthode de `docs/evolution.md` mesure « `build/assets/index-*.js`, the only script » et « `build/assets/index-*.css`, the only stylesheet ». Sur `a449e89`, le build compte 10 scripts et 5 feuilles de style : le script d'entrée, `Icon-*.js` que la page précharge, et des morceaux importés à la demande (historique, réglages, partage, particules).
- Choix provisoire : le tableau donne le script d'entrée seul, comparable aux lignes précédentes, puis le total des 10 scripts ; la feuille d'entrée, puis le total des 5 feuilles. Mêmes commandes `wc -c` et `gzip -c`. Les polices de `public/fonts/` et les images ne sont pas comptées.
- Question : faut-il aussi suivre ce que charge la première page (entrée, `Icon-*.js` et feuille d'entrée), ou compter les polices et les images ?
- Réponse : suivre aussi ce que charge la première page (script d'entrée, `Icon-*.js` et feuille d'entrée), puisque c'est ce que mesure le budget (J134). Pas les polices ni les images.
- Suivi : [#189](https://github.com/AIssoufi/calculator/issues/189)
