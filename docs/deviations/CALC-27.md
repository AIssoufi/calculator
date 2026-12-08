# Écarts de CALC-27

Ticket : #27

## CALC-27-E1 · Retour arrière garde « C puis AC » : le ticket contredit Q13

- Date : 2026-12-08 01:32
- Bloquant : non
- Constat : le ticket #27 (écrit le 2026-10-21) demande qu'un appui sur Retour arrière supprime le dernier chiffre de la saisie (« an entry of one digit becomes `0`, a lone `-` sign goes too »), avec une action `pressBackspace` du moteur. Le designer a tranché l'inverse le 2026-12-07 dans [REPONSES.md, Q13](../design/refonte-neon/REPONSES.md#questions) : « Retour arrière garde son rôle d'aujourd'hui : C puis AC, comme Échap. Affiché dans la liste des raccourcis (« C puis AC : Échap ou ⌫ »). Pas de suppression du dernier chiffre. » La liste des raccourcis des Réglages affiche déjà « C puis AC : Échap ou Retour arrière » (#112), et `docs/engine.md` décrit le même rôle.
- Choix provisoire : la décision Q13, plus récente, est suivie : Retour arrière efface toujours la saisie puis tout, comme Échap. Ni `deleteLastDigit` ni `pressBackspace` ne sont ajoutés, car aucune touche ni aucun raccourci ne les appellerait. La pull request de CALC-27 ne livre que les libellés `=` et `%` partagés avec leurs raccourcis ; les avertissements `act()` de `FunctionPad` ont disparu avec ce composant lors de la refonte (voir CALC-27-E2). #27 reste ouvert jusqu’à la réponse.
- Question : confirmez-vous Q13, auquel cas #27 se ferme sans la suppression du dernier chiffre, ou faut-il revenir sur Q13 pour que Retour arrière supprime le dernier chiffre (avec un nouveau libellé dans la liste des raccourcis des Réglages) ?
- Réponse : Q13 confirmée : Retour arrière fait C puis AC, comme Échap. #27 se ferme sans la suppression du dernier chiffre.
- Suivi : #27 fermé par CALC-180 ([#180](https://github.com/AIssoufi/calculator/issues/180)), sans la suppression du dernier chiffre.

## CALC-27-E2 · Un test de l'historique imprime un avertissement act() de React (hors ticket)

- Date : 2026-12-08 01:32
- Bloquant : non
- Constat : le ticket #27 demande que `pnpm vitest run --reporter=default` n'imprime plus les avertissements « not wrapped in act » des tests de `FunctionPad`. Ce composant n'existe plus depuis la refonte, et aucun de ces avertissements ne s'imprime aujourd'hui. Un autre avertissement de React reste dans la sortie : « A component suspended inside an `act` scope, but the `act` call was not awaited », pour le test « keeps a search that shows the row whose note opens » de `src/features/history/HistoryContent/HistoryContent.spec.tsx` (ligne 118), qui appelle `act` sans `await` alors que le composant se suspend. Le test passe ; seul le reporter par défaut le montre, le reporter des agents de Vitest le cache.
- Choix provisoire : rien n'est changé dans ce ticket, qui ne touche pas à l'historique.
- Question : ouvrir un ticket pour attendre cet `act` (`await act(async () => …)`) et vérifier que la sortie des tests ne contient plus aucun avertissement de React ?
- Réponse : oui, un ticket pour attendre cet `act` et vérifier que la sortie des tests ne contient plus aucun avertissement de React.
- Suivi : [#185](https://github.com/AIssoufi/calculator/issues/185)
