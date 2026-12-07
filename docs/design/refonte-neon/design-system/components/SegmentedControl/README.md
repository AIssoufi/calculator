# SegmentedControl

Choix exclusif en pilule, pour le réglage Effets (Plein, Doux, Désactivés).

Chaque segment est un bouton avec `aria-pressed`. Le segment actif prend `bg-300`, le texte `neon-cyan` et `glow-cyan`. Changer l'intensité des effets déclenche immédiatement une gerbe d'aperçu à cette intensité : `particle-operator` points cyan, magenta et ambre, depuis le milieu du segment, même quand le système demande moins de mouvement, puisque la personne demande à voir ce qu'elle choisit ; Désactivés ne dessine rien. Dans une boîte de dialogue, la gerbe part d'un canevas propre au panneau, au-dessus du voile.

Focus du clavier : `glow-cyan` sur le segment ; le segment pressé ajoute un anneau `neon-cyan` de 2px décalé de 2px. En contraste forcé, la pilule a un contour `CanvasText`, le segment pressé les couleurs d'une sélection (`SelectedItem`, `SelectedItemText`), le focus un contour `Highlight`.
