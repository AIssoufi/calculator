# Presence

Les participants d'une session : pile d'avatars, curseur distant et touche pressée par un autre.

Avatar : initiale sur la couleur du participant (`--peer`), anneau `bg-000` pour séparer les avatars empilés. Le vôtre (`e-avatar--me`) est neutre et toujours en dernier. Un participant inactif prend `is-away` : couleur éteinte (`saturate(0)`), texte au même contraste, et la mention « · inactif » après son prénom. Curseur (`e-cursor`) : flèche dans `--peer` et étiquette avec le prénom, position lissée par `dur-cursor`. Touche pressée par un autre : `is-peer` avec le même `--peer`.

L'intégration fournit : la couleur de chaque participant, globale à la session (l'hôte en `ink`, les invités en `peer-1` à `peer-3` par ordre d'arrivée), les positions de curseur reçues (en coordonnées relatives à la calculatrice, pour que deux écrans de tailles différentes concordent), et l'état actif ou absent.
