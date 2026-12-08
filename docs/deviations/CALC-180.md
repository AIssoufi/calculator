# Écarts de CALC-180

Ticket : #180

## CALC-180-E1 · Colonne du texte de la page 404 : 424px dans l'app, 420px sur la maquette corrigée

- Date : 2026-12-08 07:08
- Bloquant : non
- Constat : en réponse à CALC-113-E1, la maquette `maquettes-source/Error404.dc.html` et sa capture `ecrans/Error404.png` dessinent maintenant l'écran de la 404 à la taille de celui de la calculatrice (`calc-width`, 424 × 164). Mais la colonne du texte, à droite, garde `max-width: 420px`, une largeur qu'aucun jeton ne donne. L'app lui donne `calc-width` (424px), comme à l'écran (`src/error-pages/error-pages.css`). L'écran et le texte étant centrés ensemble, avec 4px de plus, tout le groupe se tient 2px à gauche de la capture à 1440 × 900 : l'écran commence à 264px au lieu de 266px, le titre, la phrase et le bouton à 752px au lieu de 754px. Avec l'ancienne capture, dont l'écran faisait 420px, les deux écarts s'annulaient.
- Choix provisoire : l'app garde `calc-width` pour la colonne du texte. Le test visuel de la 404 (`e2e/visual.spec.ts`) compare chaque partie à sa place sur la nouvelle capture, avec 2px d'écart permis au lieu de 1.
- Question : la colonne du texte de la 404 doit-elle prendre `calc-width` (424px) sur la maquette, comme l'écran à sa gauche, ou garder 420px, et alors avec quel jeton ?
- Réponse : la colonne du texte prend `calc-width` (424px). La maquette `Error404.dc.html` et la capture `ecrans/Error404.png` sont corrigées ; la tolérance du test visuel revient à 1px.
- Suivi : Aucun dans l'app : CALC-199 ([#199](https://github.com/AIssoufi/calculator/issues/199)) apporte la maquette et la capture corrigées sur `master`, et compare chaque partie de la 404 à sa place sur la capture, à 1px près.
