# Display

L'écran : l'expression en cours au-dessus, le résultat en grand, et sous le résultat la puce « Ajouter une note » juste après un calcul.

L'expression suit le moteur gauche à droite (`2 + 3 × 4` donne 20) : elle montre la suite des saisies, opérateur en attente en `neon-magenta` jusqu'à l'appui sur =, puis toute l'expression passe en `ink-muted`. Le résultat est en `result-xl`, réduit à `result-md` au-delà de 9 caractères, sur desktop comme sur mobile ; les grands nombres s'écrivent `1,23456789013e+11`. Une expression plus large que l'écran garde sa fin et met « … » à son début (« … 456 789 + 123 456 789 = ») : la ligne est en `direction: rtl` avec `text-overflow: ellipsis`, le texte dans un `<bdi>` de gauche à droite. Un clic sur le résultat le copie (toast « Copié » et petite gerbe cyan). En erreur, l'écran prend `red-soft` et `glow-red`, le texte « Erreur » en `neon-red`.

Seul l'élément du résultat porte `role="status"` : il est annoncé, l'expression et la puce ne le sont pas. La puce « Ajouter une note » s'appelle « Ajouter ou modifier la note » pour les lecteurs d'écran.
