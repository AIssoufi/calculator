# SharedCard

Encadré d'un calcul reçu par lien (`/?c=…`), au-dessus de la calculatrice.

`e-shared-card` : bord `cyan-line`, halo `cyan-soft`. Libellé `e-shared-card__label` « Calcul partagé » avec icône lien, puis l'expression, le résultat en `result-md` et la note en ambre s'il y en a une. C'est une `section` nommée « Calcul partagé », sans `role="status"`. Actions : « Garder dans mon historique » (puce cyan, ajoute la ligne à l'historique) et « Fermer ». La calculatrice dessous affiche déjà le calcul, prêt à être continué. Pas de squelette : tout est dans le lien. Un lien illisible affiche le toast « Ce lien de calcul est incomplet » et une calculatrice vide.
