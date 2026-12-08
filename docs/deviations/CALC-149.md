# Écarts de CALC-149

Ticket : #149

## CALC-149-E1 · « Réutiliser » remet le résultat arrondi, pas sa valeur entière

- Date : 2026-12-08 01:12
- Bloquant : non
- Constat : la réponse à Q59 de [`REPONSES.md`](../design/refonte-neon/REPONSES.md) demande que l'historique garde « la valeur entière d'un nombre repris d'un résultat ». #149 le fait pour les nombres d'un calcul : `1 ÷ 3 =` puis `× 3 =` garde la ligne « 0,333333333333 × 3 = 1 », avec la valeur entière du tiers, et son lien redonne `1`. Mais le résultat d'une ligne reste gardé tel que l'écran l'affiche, arrondi à 12 chiffres : « Réutiliser » sur la ligne « 1 ÷ 3 = 0,333333333333 » remet 0,333333333333 à l'écran, et `× 3 =` donne alors « 0,999999999999 », alors que la même suite tapée sans passer par l'historique donne `1`. Ni le ticket ni Q59 ne parlent de « Réutiliser ».
- Choix provisoire : « Réutiliser » reste comme avant #149 : il remet le résultat tel que la ligne l'affiche, et la ligne qui suit garde ce nombre sans valeur entière, donc son lien redonne bien « 0,999999999999 ». Changer cela demande de garder aussi la valeur entière du résultat de chaque ligne, un champ de plus dans l'historique.
- Question : « Réutiliser » doit-il remettre la valeur entière du résultat, pour que `× 3 =` redonne `1` comme sans l'historique, ou le nombre tel que la ligne l'affiche, comme aujourd'hui ?
- Réponse : « Réutiliser » doit remettre la valeur entière du résultat, pour que `× 3 =` redonne `1`, comme sans l'historique : c'est le sens de Q59. Ouvrir un ticket qui garde, pour chaque ligne, la valeur entière de son résultat et la marque d'un nombre arrondi, utilisées par « Réutiliser » et par le lien. Ce même ticket règle CALC-88-E2.
- Suivi : [#182](https://github.com/AIssoufi/calculator/issues/182)
