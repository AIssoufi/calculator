# Display

L'écran : l'expression en cours au-dessus, le résultat en grand, et sous le résultat la puce « Ajouter une note » juste après un calcul.

L'expression suit le moteur gauche à droite (`2 + 3 × 4` donne 20) : elle montre la suite des saisies, opérateur en attente en `neon-magenta` jusqu'à l'appui sur =, puis toute l'expression passe en `ink-muted`. Le résultat est en `result-xl`, réduit à `result-md` au-delà de 9 caractères, sur desktop comme sur mobile ; les grands nombres s'écrivent `1,23456789013e+11`. Une expression plus large que l'écran garde sa fin et met « … » à son début (« … 456 789 + 123 456 789 = ») : la ligne est en `direction: rtl` avec `text-overflow: ellipsis`, le texte dans un `<bdi>` de gauche à droite. Un clic sur le résultat le copie (toast « Copié » et petite gerbe cyan), au format de Copier de l'historique : `1250,75`, `-7,25`. En erreur, l'écran prend `red-soft` et `glow-red`, le texte « Erreur » en `neon-red`.

La puce (`e-chip--amber`, `space-1` sous le résultat) ouvre l'historique sur le champ de la note de ce calcul. Une fois enregistrée, la note la remplace à la même hauteur (`e-screen__note`, `neon-amber` sur une ligne, coupée par « … »), jusqu'à la touche suivante. La puce et la note ne s'affichent que là où l'écran les tient sans pousser les touches : téléphone en portrait d'au moins `bp-tall-phone` (650px) de haut, et toute fenêtre plus large d'au moins `bp-tall` de haut. En paysage, sur un téléphone plus bas et dans le desktop resserré, elles sont cachées : « Note » dans la ligne de l'historique reste le chemin.

Seul l'élément du résultat porte `role="status"` : il est annoncé, l'expression et la puce ne le sont pas. La puce s'appelle comme elle s'écrit, « Ajouter une note », pour respecter WCAG 2.5.3.
