# HistoryItem

Une ligne de l'historique : expression, résultat, heure, note facultative, et les actions de la ligne.

Au repos, seules l'expression, le résultat, l'heure et la note sont visibles ; les actions apparaissent au survol, au focus ou quand la ligne est sélectionnée (sur mobile : appui sur la ligne). Ordre des actions, toujours le même : Réutiliser, Copier, Note, Partager, Épingler, puis Supprimer isolé à droite. Réutiliser place le résultat dans l'écran comme nouveau nombre. Les lignes sont groupées par jour avec un intertitre `caption` (« Aujourd'hui », « Hier », « 3 déc. »). Une ligne épinglée remonte dans un groupe « Épinglés ».

Données attendues : `expression`, `result`, `createdAt`, `note?`, `pinned`. Stockage local uniquement.
