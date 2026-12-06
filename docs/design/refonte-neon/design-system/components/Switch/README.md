# Switch

Interrupteur pour un choix qui s'applique tout de suite (Inclure la note dans un partage, Synchroniser aussi les réglages).

Bouton `e-switch` avec `role="switch"` et `aria-checked`. Éteint : piste `bg-300`, pastille `ink-muted`. Allumé : piste `cyan-soft`, bord et pastille `neon-cyan`. Zone cliquable `hit-min` en largeur, `pill-height` en hauteur, dans une ligne de réglage d'au moins `hit-min`. Le libellé est un vrai texte relié par `aria-labelledby` ; un clic sur la ligne entière bascule l'interrupteur.

Pas d'interrupteur pour un choix entre plus de deux valeurs : c'est `SegmentedControl`.
