# Écarts de CALC-67

Ticket : #67

## CALC-67-E1 · Touches d'opérateur en boutons bascule (`aria-pressed`)

- Date : 2026-12-08 02:03
- Bloquant : non
- Constat : le ticket propose (option a) de marquer l'opérateur en attente avec `aria-pressed="true"` ; la refonte l'affiche déjà (touche `is-armed` en magenta, ligne d'expression `5 +`), mais ni la fiche [Key](../design/refonte-neon/design-system/components/Key/README.md) ni la section accessibilité du [README du design system](../design/refonte-neon/design-system/README.md) ne disent comment un lecteur d'écran l'apprend. L'option b du ticket (l'expression dans la zone annoncée) contredit la fiche [Display](../design/refonte-neon/design-system/components/Display/README.md) : « Seul l'élément du résultat porte `role="status"` ».
- Choix provisoire : les quatre opérateurs sont des boutons bascule : `aria-pressed="true"` sur l'opérateur armé, `"false"` sur les autres, pour qu'ils ne changent jamais de rôle entre bouton et bouton bascule ; les autres touches restent des boutons simples. Un lecteur d'écran lit donc « Plus, bouton bascule, enfoncé ». L'aspect ne change pas : il suit toujours la classe `is-armed`.
- Question : garder les opérateurs en boutons bascule, et l'ajouter à la fiche Key (« `aria-pressed` sur les opérateurs, vrai tant qu'ils sont armés ») ?
- Réponse : gardés, les opérateurs en boutons bascule. La fiche Key le dit.
- Suivi : Aucun dans l'app : le designer a complété la fiche Key, apportée sur `master` par CALC-180 ([#180](https://github.com/AIssoufi/calculator/issues/180)).

## CALC-67-E2 · Ce que le lecteur d'écran n'annonce toujours pas

- Date : 2026-12-08 02:03
- Bloquant : non
- Constat : le ticket relève aussi qu'« un second nombre égal à celui affiché » ne change rien : après `5 + 5`, le résultat reste `5`, donc la zone `role="status"` n'annonce rien. De même, l'état enfoncé d'un opérateur n'est annoncé au moment de l'appui que si la touche a le focus (Tab puis Entrée) ; tapé au clavier physique depuis la page, ou cliqué (le clic rend le focus à la page), il ne s'entend qu'en revenant sur la touche. Les critères d'acceptation ne couvrent que « après `5 +`, l'opérateur est visible et exposé ».
- Choix provisoire : rien de plus que l'état `aria-pressed` (écart E1) ; la règle de la fiche Display reste : seul le résultat est annoncé.
- Question : faut-il annoncer davantage, par exemple réannoncer le résultat même inchangé après un chiffre (`5 + 5`), ou annoncer l'opérateur choisi (« Plus ») dans une zone polie à part ? Si oui, ce sera un ticket à part.
- Réponse : rien de plus. Une personne au clavier entend déjà la touche qu'elle presse ; la règle de la fiche Display reste.
- Suivi : Aucun : la règle de la fiche Display reste.
