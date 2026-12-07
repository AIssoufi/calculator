# Toast

Confirmation brève en bas de l'écran (au-dessus de la calculatrice sur mobile), affichée `dur-toast`.

Icône `check` en `neon-lime` pour une réussite, `circle-alert` en `neon-red` pour un échec. Texte court qui tient sur une ligne, sans point final (« Copié », « Lien copié », « Copie impossible », « Calcul supprimé · Annuler », « Historique indisponible · Recharger »). Un toast avec une action reste `dur-undo`. Un seul toast à la fois : le nouveau remplace l'ancien. Région `aria-live="polite"`.

Pendant qu'une feuille est ouverte, le toast s'affiche dans la feuille, et il se ferme avec elle : l'action faite reste faite. Dans une fenêtre plus basse que `bp-tall`, plus large que `bp-compact`, le toast de la page va en haut, au milieu de l'en-tête, pour ne pas couvrir les touches.

« Historique indisponible · Recharger » s'affiche quand le contenu de l'historique ne se charge pas (hors ligne, ou après une mise en ligne) ; « Recharger » recharge la page.
