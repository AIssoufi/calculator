# HistoryItem

Une ligne de l'historique : expression, résultat, heure, note facultative, et les actions de la ligne.

Au repos, seules l'expression, le résultat, l'heure et la note sont visibles. Les actions s'ouvrent quand la ligne est sélectionnée, par un appui sur la ligne, à la souris comme au doigt, et au focus du clavier. Le survol éclaire seulement la ligne (`bg-300`, l'heure en `ink-muted` pour rester lisible) : il n'ouvre rien, pour qu'une ligne ne grandisse jamais sous le pointeur. Ordre des actions, toujours le même : Réutiliser, Copier, Note, Partager, Épingler, puis Supprimer isolé à droite. Les actions sont espacées de `space-1` ; quand les six ne tiennent pas sur une ligne (moins de 352px de large), Supprimer passe à la ligne, toujours à droite, et chaque bouton garde `hit-min`. Réutiliser place le résultat dans l'écran comme nouveau nombre.

Copier met dans le presse-papiers le nombre tel qu'un tableur ou une autre calculatrice le relit : sans espace des milliers, virgule décimale, signe moins ordinaire (`1250,75`, `-7,25`, `1,23456789013e+11`). Le clic sur le résultat de l'écran et Ctrl C copient le même texte.

Le bouton Note, une icône sans texte, s'appelle « Ajouter ou modifier la note » pour les lecteurs d'écran.

Les lignes sont groupées par jour avec un intertitre `caption` : « Aujourd'hui », « Hier », puis le jour et le mois abrégé (« 3 déc. »), avec l'année pour une autre année que l'année en cours (« 30 déc. 2025 »). Mois abrégés : janv., févr., mars, avr., mai, juin, juil., août, sept., oct., nov., déc. Une ligne épinglée remonte dans un groupe « Épinglés ».

Calcul fait en session : l'avatar de 20 px (`e-avatar--sm`, cerclé `e-avatar--me` pour soi) précède l'expression à `space-2`, avec pour titre le prénom ou « Vous ». Il est masqué aux lecteurs d'écran ; un texte caché lit le prénom ou « Vous » suivi d'une virgule avant l'expression : « Sarah, 1 250 × 12 %, 14:08, = 150 » (#270). Après un rechargement, l'historique ne garde des autres que l'initiale et la couleur : l'avatar prend pour titre « Participant S » et le lecteur d'écran lit « Participant S, … » (#269). Un calcul fait seul n'a ni avatar ni texte caché.

Données attendues : `expression`, `result`, `createdAt`, `note?`, `pinned`, `author?` (initiale, couleur, marque « Vous », jamais le prénom complet d'un autre). Stockage local uniquement.
