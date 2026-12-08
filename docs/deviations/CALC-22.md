# Écarts de CALC-22

Ticket : #22

## CALC-22-E1 · eslint-plugin-react remplacé par @eslint-react pour passer à ESLint 10

- Date : 2026-12-08 01:20
- Bloquant : non
- Constat : le ticket #22 propose deux voies : attendre une version d'`eslint-plugin-react` qui accepte ESLint 10, ou « évaluer » son remplacement par `@eslint-react/eslint-plugin`. Aucune version d'`eslint-plugin-react` n'est sortie depuis la 7.37.5 du 3 avril 2025, qui n'accepte qu'ESLint 9 au plus, et ESLint 9 n'est plus maintenu (npm l'affiche comme « no longer supported »). Le critère « mêmes règles qu'avant (React, hooks) » ne peut donc pas être tenu à l'identique : les règles changent de plugin et de nom.
- Choix provisoire : `@eslint-react/eslint-plugin` 5.30 remplace `eslint-plugin-react`, avec son jeu recommandé pour TypeScript ; `eslint-plugin-react-hooks` reste pour les règles des hooks, qui sont exactement celles d'avant. Chacune des 18 anciennes règles React est reprise par une règle d'`@eslint-react` ou par TypeScript, vérifié sur un fichier jetable qui les enfreignait toutes (tableau dans `docs/decisions/0020-lint-react-with-eslint-react-on-eslint-10.md`). Une seule perte : une apostrophe droite `'` ou un guillemet droit `"` dans le texte d'un composant n'est plus signalé (`>` et `}` restent refusés). Revenir en arrière tient en un revert de la pull request, qui remettrait ESLint 9.
- Question : valider ce remplacement, ou préférer revenir à ESLint 9 et attendre `eslint-plugin-react` ?
- Réponse : validé, `@eslint-react` sur ESLint 10.
- Suivi : Aucun : le choix provisoire reste.

## CALC-22-E2 · TypeScript 7 toujours bloqué par typescript-eslint, #22 reste ouvert

- Date : 2026-12-08 01:20
- Bloquant : non
- Constat : un commentaire de #22 ajoute au ticket le passage à TypeScript 7 « une fois que typescript-eslint le prend en charge ». La dernière version, typescript-eslint 8.75.0 du 7 décembre 2026, n'accepte toujours que TypeScript `>=4.8.4 <6.1.0`, et `@eslint-react` s'appuie sur les mêmes paquets. TypeScript 7.0, le portage natif du compilateur, n'a pas encore d'API JavaScript (décision `docs/decisions/0011-move-to-typescript.md`).
- Choix provisoire : TypeScript reste en `~6.0.3`. La pull request de CALC-22 ne livre que la partie ESLint 10 et laisse #22 ouvert pour TypeScript 7.
- Question : garder #22 ouvert pour TypeScript 7, ou le fermer et ouvrir un ticket dédié à TypeScript 7 ?
- Réponse : fermer #22 et ouvrir un ticket dédié à TypeScript 7, en attente de typescript-eslint.
- Suivi : #22 fermé par CALC-180 ([#180](https://github.com/AIssoufi/calculator/issues/180)) ; TypeScript 7 : [#183](https://github.com/AIssoufi/calculator/issues/183).

## CALC-22-E3 · useSheetDrag porte le préfixe des hooks sans appeler de hook (hors ticket)

- Date : 2026-12-08 01:20
- Bloquant : non
- Constat : le jeu recommandé d'`@eslint-react` signale un avertissement (`no-unnecessary-use-prefix`) sur `src/hooks/useSheetDrag/useSheetDrag.ts` : la fonction `useSheetDrag`, utilisée par la feuille de l'historique et par le panneau des réglages, ne fait que renvoyer le gestionnaire du glissement et n'appelle aucun hook de React. Son nom fait croire qu'elle suit les règles des hooks. Le lint passe : c'est un avertissement, pas une erreur.
- Choix provisoire : rien n'est changé dans ce ticket, qui ne touche que l'outillage ; l'avertissement reste visible dans la sortie de `pnpm lint`.
- Question : ouvrir un ticket pour la renommer en fonction ordinaire (par exemple `createSheetDragHandler`, hors de `src/hooks/`), ou garder ce nom et désactiver la règle pour elle ?
- Réponse : ouvrir un ticket pour renommer `useSheetDrag` en fonction ordinaire (`createSheetDragHandler`, hors de `src/hooks/`).
- Suivi : [#184](https://github.com/AIssoufi/calculator/issues/184)
