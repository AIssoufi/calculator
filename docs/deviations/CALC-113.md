# Écarts de CALC-113

Ticket : #113

## CALC-113-E1 · Taille de l'écran de la page 404

- Date : 2026-12-08 03:06
- Bloquant : non
- Constat : la maquette `Error404.dc.html` (ligne 18) dessine l'écran en erreur à 420 × 200 px, avec « 404 » en 96 px sur une ligne de 100 px. Aucun jeton n'a ces valeurs : le corps de la calculatrice mesure `calc-width` (424 px), l'écran a `display-min` (164 px) de haut, et le plus grand style du résultat est `result-xl` (64/68 px). `ghost-size` vaut bien 420 px, mais c'est la taille du chiffre fantôme. Le ticket interdit d'inventer une valeur absente des jetons.
- Choix provisoire : l'écran de la 404 est celui de la calculatrice : largeur `calc-width` (424 px, 4 px de plus à gauche que la maquette ; le texte reste à sa place), hauteur `display-min` (164 px au lieu de 200), « 404 » en `result-xl` (64 px au lieu de 96). Réversible en trois lignes de `src/error-pages/error-pages.css`, une fois les jetons créés.
- Question : créer des jetons pour cet écran (par exemple une largeur de 420 px, une hauteur de 200 px et un style de résultat de 96/100 px), ou garder l'écran de la calculatrice tel qu'il est livré ?
- Réponse : gardé, l'écran de la calculatrice (`calc-width`, `display-min`, `result-xl`), sans nouveaux jetons. La maquette `Error404.dc.html` et sa capture `ecrans/Error404.png` sont corrigées à ces valeurs.
- Suivi : Aucun dans l'app : le designer a corrigé la maquette et sa capture, apportées sur `master` par CALC-180 ([#180](https://github.com/AIssoufi/calculator/issues/180)), qui compare la page à la nouvelle capture ; la colonne du texte : CALC-180-E1.

## CALC-113-E2 · Pages d'erreur aux tailles que les maquettes ne dessinent pas

- Date : 2026-12-08 03:06
- Bloquant : non
- Constat : `Error404` n'existe qu'en desktop (1440 × 900) et `ErrorServer` qu'en téléphone (390 × 844). Le README du design system (« Erreurs ») ne dit pas comment chaque page se tient aux autres largeurs, alors que les deux pages répondent à toutes les tailles d'écran.
- Choix provisoire : marges, en-tête et pied de page de la calculatrice à chaque largeur. Sous `bp-compact`, l'écran de la 404 passe au-dessus du texte, en pleine largeur, à `space-8` du titre, et son bouton prend toute la largeur comme ceux de la 503 ; sur une tablette, les deux blocs s'empilent au milieu de la page ; en paysage de téléphone, ils restent côte à côte, chacun sur la moitié de la largeur. Au-delà d'un téléphone, la 503 garde sa colonne, large de `calc-width` et centrée, son titre en `page-title` comme celui de la 404 ; en paysage, la page défile. Le titre des deux pages prend `heading` sous `bp-compact` et en paysage (« Titre d'une page mobile », `tokens.json`), d'où 24/30 px au lieu des 26/32 px de la maquette ErrorServer.
- Question : ces mises en page conviennent-elles, ou faut-il dessiner la 404 sur téléphone et la 503 sur desktop ?
- Réponse : ces mises en page conviennent ; pas de maquette de plus.
- Suivi : Aucun : le choix provisoire reste.
