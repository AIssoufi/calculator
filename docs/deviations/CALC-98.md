# Écarts de CALC-98

Ticket : #98

## CALC-98-E1 · Ligne d'expression quand un % déborde

- Date : 2026-12-08 02:33
- Bloquant : non
- Constat : le ticket [#98](https://github.com/AIssoufi/calculator/issues/98) demande « Erreur » quand un `%` déborde (`999 999 999 × 999 999 999`, `=` 33 fois en tout, puis `+ 999 999 999 %`), mais ne dit pas ce que montre la ligne d'expression au-dessus. Avant le correctif, l'écran affichait `0` sous `9,99999966e+305 +`. Ni la maquette Main ni les réponses M4 et J66 ne traitent une erreur causée par `%` : la seule règle proche est celle du code, pour un opérateur dont le total déborde, qui termine l'expression par `=` comme l'erreur le montre (`6 ÷ 0 +` affiche `6 ÷ 0 =`, `src/features/calculator/expression.ts`, `followOperator`).
- Choix provisoire : même règle que pour un opérateur : l'expression se termine par le pourcentage puis `=`, soit `9,99999966e+305 + 999 999 999 % =`, grisée comme un calcul terminé, au-dessus de « Erreur » en rouge. Rien n'entre dans l'historique (J66), et un chiffre repart d'une expression vide (M4). Les éclats et le tremblement de l'erreur suivent l'étincelle du `%`, comme ils suivent l'anneau d'un opérateur qui déborde. Réversible dans `followPercent` en quelques lignes.
- Question : garder `… + 999 999 999 % =` au-dessus de « Erreur », ou laisser l'expression telle qu'elle était avant le `%` (`9,99999966e+305 +`, opérateur en magenta) ?
- Réponse :
- Suivi :
