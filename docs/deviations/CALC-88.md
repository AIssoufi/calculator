# Écarts de CALC-88

Ticket : #88

## CALC-88-E1 · Un résultat calculé à partir d'un nombre arrondi n'est plus affiché en entier

- Date : 2026-12-08 01:39
- Bloquant : non
- Constat : le ticket demande « show a result in full only when it is known to be exact » ([#88](https://github.com/AIssoufi/calculator/issues/88), commentaire du 2026-10-31) et donne deux produits dont la virgule se perd près de 2^52. Il ne dit rien des calculs qui partent d'un nombre déjà arrondi. Or, pour que `9539234.09 × 562942408 = + 1 =` ne montre pas « 5 370 039 409 100 290 » comme exact, le moteur doit retenir qu'un résultat est arrondi et le transmettre aux opérations suivantes. Cela touche aussi des calculs que le ticket ne cite pas : `1 ÷ 3 = × 300000000 = × 1000 =` montrait « 100 000 000 000 », et « Réutiliser » sur une ligne dont le résultat est « 1,23456789013e+11 » remettait « 123 456 789 013 » à l'écran.
- Choix provisoire : à partir de 10^11, un résultat calculé à partir d'un nombre arrondi (un tiers, un entier dont la virgule s'est perdue, un nombre inférieur à 2^53 écrit avec un exposant positif, remis par « Réutiliser » ou un lien) s'affiche en notation exponentielle : « 1e+11 » pour le tiers, « 1,23456789013e+11 » pour la ligne réutilisée. Sous 10^11, rien ne change. Le changement tient à un drapeau du moteur (`isRounded`) : le retirer est simple.
- Question : un résultat issu d'un nombre arrondi doit-il, comme maintenant, s'afficher en notation exponentielle dès 10^11, ou en entier comme avant ?
- Réponse : gardé, la notation exponentielle dès 10^11 pour un résultat issu d'un nombre arrondi : un nombre arrondi ne doit jamais avoir l'air exact.
- Suivi : Aucun : le choix provisoire reste.

## CALC-88-E2 · L'historique et le lien ne disent pas si un nombre repris d'un résultat était arrondi

- Date : 2026-12-08 01:39
- Bloquant : non
- Constat : depuis #149, un nombre repris d'un résultat voyage dans le lien avec sa valeur entière (`?c=5370039409100289+1`), et « Partager ce calcul » ne propose le lien que si la calculatrice qui l'ouvre redonne le résultat de la ligne (J116, [`link.ts`](../../src/features/share/utils/link.ts)). Le lien ne dit pas si ce nombre était arrondi, ce dont dépend désormais l'affichage d'un résultat entier d'au moins 10^11 (CALC-88-E1) : l'entier arrondi `5370039409100289` (de `9539234.09 × 562942408`) et l'entier exact `1234567890123456` s'écrivent de la même façon dans le lien.
- Choix provisoire : la calculatrice qui ouvre un lien prend pour arrondie une valeur entière de plus de 15 chiffres significatifs, zéros de fin exclus, comme `0.3333333333333333` ou `5370039409100289`, et pour exacte une valeur plus courte, comme `123456789012.5` ou `8999999910000000`. Le lien de `9539234.09 × 562942408 = + 1 =` redonne donc « 5,3700394091e+15 ». En revanche, une ligne qui reprend un entier exact de 16 chiffres, comme « 1 234 567 890 123 456 + 1 », n'a plus de lien : le contrôle existant le retire, donc aucun lien ne donne un autre résultat. De même, un entier arrondi que l'écran montre en entier, sous 10^11, ne garde pas sa marque dans l'historique ni dans le lien : la ligne « 100 000 000 × 1 000 = 1e+11 » de `1 ÷ 3 = × 300000000 = × 1000 =` (CALC-88-E1) n'a pas de lien, ni une ligne qui reprend un résultat exact à virgule de plus de 15 chiffres, comme `123456789012.0001`. Les zéros de fin sont exclus pour que les entiers exacts courants, comme le `1234567890000000` de `123456789 × 10000000 =`, gardent leur lien ; en contrepartie, un entier arrondi de 16 chiffres qui finit par 0, comme le `5370039409100290` de `9539234.09 × 562942408 = + 1 =`, est relu exact, et la ligne qui le reprend n'a pas de lien. L'image et le texte copié restent proposés. « Réutiliser » remet le texte de la ligne, avec la même limite : un nombre en exposant y revient arrondi sous 2^53, ou au-delà quand sa mantisse garde les 12 chiffres de l'écran (`1,52415787502e+16`), mais un nombre arrondi que l'écran montre sans exposant, comme `100 000 000` ou `0,333333333333`, ou au-delà de 2^53 avec une mantisse plus courte, comme `1e+21`, y revient exact : `1 ÷ 3 = × 300000000 =`, puis « Réutiliser » et `× 1000 =`, montre « 100 000 000 000 » quand les mêmes touches tapées d'affilée montrent « 1e+11 ». À l'inverse, un résultat exact au-delà de 2^53 dont la mantisse garde les 12 chiffres, comme le `1,23580245789e+16` de `123456789 × 1001 = × 100000 =`, y revient arrondi : `÷ 100000 =` montre alors « 1,23580245789e+11 » au lieu de « 123 580 245 789 ». Les lignes enregistrées avant ce ticket, qui montrent en entier un entier arrondi comme `5370039409100289`, sont aussi reprises comme exactes.
- Question : ces cas rares peuvent-ils rester ainsi, ou faut-il un ticket qui garde la marque d'un nombre arrondi dans l'historique et dans le code du lien (un suffixe, par exemple), pour que toutes les lignes gardent leur lien et que « Réutiliser » garde cette marque ?
- Réponse : réglé par le ticket de CALC-149-E1, qui garde la marque d'un nombre arrondi dans l'historique et dans le lien.
- Suivi : Réglé par [#182](https://github.com/AIssoufi/calculator/issues/182), le ticket de CALC-149-E1.

## CALC-88-E3 · Hors ticket : un résultat exact à virgule garde le bruit du calcul flottant

- Date : 2026-12-08 01:58
- Bloquant : non
- Constat : ce ticket ramène à l'entier exact un résultat dont la valeur décimale exacte est un entier (`1234567.1 × 100000 =` donne `123456710000`). Il ne le fait pas pour un résultat exact à virgule : `0.1 × 3 =` garde la valeur `0.30000000000000004` du calcul flottant, que l'écran montre « 0,3 », que l'historique garde comme valeur entière et que le moteur marque comme arrondie. Si bien que `0.1 × 3 = × 100000000 = × 10000 =` montre « 3e+11 » au lieu de « 300 000 000 000 ». C'était déjà le cas avant ce ticket (le résultat montrait aussi « 3e+11 »).
- Choix provisoire : rien dans ce ticket, qui ne parle que des entiers ; le comportement d'avant reste.
- Question : faut-il un ticket qui garde aussi la valeur décimale exacte d'un résultat à virgule quand elle tient en 15 chiffres (`0.1 × 3` donnerait `0.3` exactement, et la suite `× 100000000 = × 10000 =` donnerait `300 000 000 000`) ?
- Réponse : oui, un ticket, priorité basse.
- Suivi : [#188](https://github.com/AIssoufi/calculator/issues/188), priorité basse.
