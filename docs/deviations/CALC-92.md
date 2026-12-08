# Écarts de CALC-92

Ticket : #92

## CALC-92-E1 · Un test e2e de l'historique échoue de temps en temps

- Date : 2026-12-08 02:41
- Bloquant : non
- Constat : hors ticket. Le test « says when the history fails to load, keeps the calculator working, and reloads (J83, Q48) » de `e2e/history.spec.ts` (ligne 282) attend deux requêtes du morceau de code de l'historique, le préchargement puis l'import (`CHUNK_REQUESTS`), mais n'en voit parfois qu'une en 5 s. Lancé 30 fois de suite en local (`--repeat-each 30`, quatre tests en parallèle), il échoue 3 fois sans trace et 4 fois avec : la trace de CALC-92 n'en est pas la cause. Il a aussi échoué une fois sur sept passages de toute la suite en local ; il passe dans les runs de la CI regardés jusqu'ici.
- Choix provisoire : rien n'est changé dans ce ticket. Avec CALC-92, un échec de ce test dans la CI laissera sa trace et sa capture dans l'artefact du run, de quoi voir quelle requête manque.
- Question : ouvrir un ticket pour rendre ce test stable (par exemple attendre le toast plutôt que compter les requêtes, ou compter les requêtes du préchargement et de l'import à part) ?
- Réponse : oui, un ticket ; attendre le toast plutôt que compter les requêtes.
- Suivi : [#190](https://github.com/AIssoufi/calculator/issues/190)
