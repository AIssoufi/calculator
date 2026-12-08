# SharedCard

Encadré d'un calcul reçu par lien (`/?c=…`).

Place :

| Fenêtre | Place de la carte |
| --- | --- |
| Téléphone en portrait d'au moins `bp-tall` de haut | Au-dessus du corps |
| Tablette et desktop d'au moins `bp-shared-card` (870px) de haut | Au-dessus du corps |
| Téléphone en portrait plus bas, tablette et desktop plus bas | Par-dessus le haut de l'écran de la calculatrice |
| Téléphone en paysage, toujours | Par-dessus le haut de la colonne de l'écran, `space-2` sous l'en-tête |

Par-dessus l'écran (`z-shared-card`), la carte reste jusqu'à sa fermeture et ne couvre jamais les touches : elle finit `space-2` au-dessus d'elles, et part du haut de l'en-tête quand la place manque. Les outils de l'en-tête restent au-dessus d'elle (`z-header`), visibles et pressables, sur le fond de la page ; sur un téléphone bas, la carte couvre le logo. Le clavier ne bouge pas. Sur desktop, le haut du panneau de l'historique reste aligné sur le haut du corps, pas sur la carte.

`e-shared-card` : bord `cyan-line`, halo `cyan-soft`. Libellé `e-shared-card__label` « Calcul partagé » avec icône lien, puis l'expression suivie du résultat en `history-result`, comme une ligne de l'historique (l'écran, juste dessous, montre déjà le résultat en grand), et la note en ambre s'il y en a une. C'est une `section` nommée « Calcul partagé », sans `role="status"`. Actions : « Garder dans mon historique » (puce cyan, ajoute la ligne à l'historique) et « Fermer ». La calculatrice dessous affiche déjà le calcul, prêt à être continué. Quand la carte s'affiche, les effets de `=` se jouent comme pour un `=` tapé (Ligne effacée, puis l'Onde depuis `=`) : le calcul arrive comme s'il venait d'être fait. Rien avec les effets désactivés ou le mouvement réduit. Pas de squelette : tout est dans le lien. Un lien illisible affiche le toast « Ce lien de calcul est incomplet » et une calculatrice vide.
