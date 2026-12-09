# Key

La touche de la calculatrice, en quatre familles (Chiffre, Fonction, Opérateur, Résultat) qui ne se mélangent jamais.

## Familles

| Famille | Classe | Touches | Couleur | Particules |
| --- | --- | --- | --- | --- |
| Chiffre | `e-key e-key--digit` | 0 à 9, « , » | `neon-cyan` à l'appui | Gerbe, `particle-digit` |
| Fonction | `e-key e-key--fn` | AC / C, ±, % | `ink` à l'appui | Étincelle, `particle-function` |
| Opérateur | `e-key e-key--op` | ÷ × − + | `neon-magenta` | Anneau, `particle-operator` |
| Résultat | `e-key e-key--eq` | = | `neon-amber` | Ligne effacée, `particle-equals` |

Le 0 prend `e-key--wide` (deux colonnes), libellé aligné à gauche.

## États

Repos : bord `line-strong`, seule la touche = garde une lueur douce. Pressé (`is-pressed`, posé aussi pendant l'appui clavier) : échelle 0,94 en `dur-press`, lueur de la famille, retour en `dur-release`. Armé (`is-armed`, opérateurs uniquement) : lueur magenta tant que le second nombre n'est pas saisi. Les quatre opérateurs sont des boutons bascule : `aria-pressed="true"` sur l'opérateur armé, `"false"` sur les autres, toujours présent pour qu'ils ne changent jamais de rôle ; les autres touches sont des boutons simples. Focus clavier : `glow-cyan`.

## Ce que fournit l'intégration

Le nom accessible, qui commence toujours par le libellé visible : « AC, tout effacer », « C, effacer la saisie », « Changer de signe » pour ±, « Multiplier ». La touche affiche C dès qu'une saisie, un résultat ou une erreur est à l'écran, AC sinon ; un appui sur C efface la saisie puis la touche redevient AC. La saisie s'arrête à 9 chiffres : la dixième touche chiffre ne fait rien, sans effet ni erreur. Une touche reçue du clavier joue le même effet que le clic. Échap et Retour arrière (⌫) jouent la touche C puis AC, comme aujourd'hui. L'intégration fournit aussi l'appel de l'effet de particules depuis le point d'appui (ou le centre de la touche pour le clavier).

## États

* Survol : `bg-300`, sauf la touche = qui garde `amber-soft` ; une famille ne prend jamais la couleur d'une autre.
* Opérateur armé (`is-armed`) : `magenta-soft` et `glow-magenta`. S'il a le focus clavier, l'anneau `glow-cyan` l'emporte sur la lueur magenta, sur le même fond.
* Contraste forcé : contour `Highlight` de 2px, en pointillés pour l'opérateur armé et la touche d'un autre participant, en trait plein pour le focus, qui l'emporte.
* Un élément qui a le focus peut poser sa lueur sur ses voisins (le lien GitHub sous le clavier mobile) : c'est accepté tant que le texte des voisins reste lisible.

Session à plusieurs (#254) : la touche pressée par un autre participant s'allume dans sa couleur (`--peer`) pendant `dur-release` (260 ms), avec ses effets teintés. Une touche refusée tremble pendant `dur-shake` ; sous mouvement réduit ou effets coupés, elle prend à la place une lueur rouge (`red-soft` et `glow-red`) pendant `dur-shake`, avec le toast « Touche non prise en compte ».
