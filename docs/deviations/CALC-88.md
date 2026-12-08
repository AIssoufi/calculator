# Écarts de CALC-88

Ticket : #88

## CALC-88-E1 · Un résultat calculé à partir d'un nombre arrondi n'est plus affiché en entier

- Date : 2026-12-08 01:39
- Bloquant : non
- Constat : le ticket demande « show a result in full only when it is known to be exact » ([#88](https://github.com/AIssoufi/calculator/issues/88), commentaire du 2026-10-31) et donne deux produits dont la virgule se perd près de 2^52. Il ne dit rien des calculs qui partent d'un nombre déjà arrondi. Or, pour que `9539234.09 × 562942408 = + 1 =` ne montre pas « 5 370 039 409 100 290 » comme exact, le moteur doit retenir qu'un résultat est arrondi et le transmettre aux opérations suivantes. Cela touche aussi des calculs que le ticket ne cite pas : `1 ÷ 3 = × 300000000 = × 1000 =` montrait « 100 000 000 000 », et « Réutiliser » sur une ligne dont le résultat est « 1,23456789013e+11 » remettait « 123 456 789 013 » à l'écran.
- Choix provisoire : à partir de 10^11, un résultat calculé à partir d'un nombre arrondi (un tiers, un entier dont la virgule s'est perdue, un nombre écrit avec un exposant positif remis par « Réutiliser » ou un lien) s'affiche en notation exponentielle : « 1e+11 » pour le tiers, « 1,23456789013e+11 » pour la ligne réutilisée. Sous 10^11, rien ne change. Le changement tient à un drapeau du moteur (`isRounded`) : le retirer est simple.
- Question : un résultat issu d'un nombre arrondi doit-il, comme maintenant, s'afficher en notation exponentielle dès 10^11, ou en entier comme avant ?
- Réponse :
- Suivi :

## CALC-88-E2 · Le lien d'un calcul qui reprend un entier arrondi n'est plus proposé

- Date : 2026-12-08 01:39
- Bloquant : non
- Constat : depuis #149, un nombre repris d'un résultat arrondi voyage dans le lien avec sa valeur entière (`?c=5370039409100289+1`), et « Partager ce calcul » ne propose le lien que si la calculatrice qui l'ouvre redonne le résultat de la ligne (J116, [`link.ts`](../../src/features/share/utils/link.ts)). Le lien ne dit pas que ce nombre était arrondi : la calculatrice qui l'ouvre le lit comme un entier exact et donne « 5 370 039 409 100 290 », alors que la ligne montre « 5,3700394091e+15 ». Ce cas ne se produit qu'avec un entier arrondi d'au moins 10^11 repris dans un calcul suivant.
- Choix provisoire : rien de plus dans ce ticket ; le contrôle existant retire le lien de ces lignes, donc aucun lien ne donne un autre résultat. L'image et le texte copié restent proposés.
- Question : faut-il un ticket qui marque dans le lien un nombre arrondi (un suffixe dans le code du calcul, par exemple), pour que ces lignes retrouvent leur lien ?
- Réponse :
- Suivi :
