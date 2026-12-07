# Sheet

Feuille qui monte du bas sur mobile et tablette (sous `bp-wide`) : historique, réglages, invitation.

`e-scrim` derrière, puis `e-sheet` avec sa poignée `e-sheet__handle`, hauteur au plus 85 % de l'écran, contenu qui défile à l'intérieur. Montée en `dur-panel` avec `ease-out`. Modèle WAI-ARIA dialog : focus piégé, Échap ou glisser vers le bas ferme, focus rendu au bouton d'origine. Le focus va d'abord à « Fermer ». Un toast déclenché dans la feuille s'affiche dans la feuille, au-dessus de son contenu, et se ferme avec elle (fiche Toast).
