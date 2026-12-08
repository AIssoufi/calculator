# Écarts de CALC-11

Ticket : #11

## CALC-11-E1 · Texte et présentation de la page sans JavaScript

- Date : 2026-12-08 01:19
- Bloquant : non
- Constat : le `<noscript>` de `index.html` disait en anglais « You need to enable JavaScript to run this app. » sur une page en français (`lang="fr"`). Ni les maquettes ni le guide « Contenu et formats » du design system (`docs/design/refonte-neon/design-system/README.md`, ligne 96) ne prévoient d'écran sans JavaScript.
- Choix provisoire : sans JavaScript, la page affiche « Activez JavaScript pour utiliser la calculatrice. » en haut à gauche, dans le texte courant (`fs-body`, Sora, encre blanche sur `bg-000`), avec une marge `space-6`. Le message est dans un `<main>` avec un titre `<h1>` caché « Calculatrice », comme celui de l'app, pour qu'axe n'y trouve rien à redire. Avec JavaScript, rien ne change.
- Question : garder ce texte et cette présentation, ou dessiner un état « JavaScript désactivé » (centré comme la page 404, avec le logo, un autre texte) ?
- Réponse : gardés, le texte et la présentation. Un écran sans JavaScript est rare ; il n'a pas besoin d'être dessiné.
- Suivi : Aucun : le choix provisoire reste.

## CALC-11-E2 · Orthographe du nom de l'auteur dans le README

- Date : 2026-12-08 01:19
- Bloquant : non
- Constat : une note du propriétaire sur CALC-11 (2026-10-21) demande d'écrire « ADAM Issoufi », comme l'auteur git, partout, README compris. Le README cible du designer, publié tel quel à la racine (journal J126), écrit « A project by **Adam Issoufi** » (`docs/design/refonte-neon/readme/README.md`, ligne 198).
- Choix provisoire : le README de la racine écrit « ADAM Issoufi ». Le README cible du dossier de la refonte n'est pas modifié, puisque seul T12 (#118) peut toucher à ce dossier.
- Question : confirmer « ADAM Issoufi », pour que #118 le garde en remplaçant le README et que le README cible soit corrigé ?
- Réponse : confirmé, « ADAM Issoufi », comme la note du propriétaire. Le README cible (`docs/design/refonte-neon/readme/README.md`) est corrigé.
- Suivi : Aucun : le designer a corrigé le README cible, apporté sur `master` par CALC-180 ([#180](https://github.com/AIssoufi/calculator/issues/180)) ; le README racine écrivait déjà « ADAM Issoufi ».

## CALC-11-E3 · Parties de CALC-11 laissées à d'autres tickets

- Date : 2026-12-08 01:19
- Bloquant : non
- Constat : la partie 2 de CALC-11 listait le README, le bloc auteur, la police Roboto, le titre caché, le texte `<noscript>` et la langue de l'interface. La refonte néon en a déjà traité ou planifié la plupart : le bloc auteur a laissé place au pied de page « Code source sur GitHub » (T2) ; le titre de la page est un `<h1>` visible « Calculatrice », identique au titre et au manifeste ; la langue est tranchée (« interface en français », `docs/design/refonte-neon/PROMPT-IMPLEMENTATION.md`, ligne 61) ; le README anglais est publié, et ses vraies captures restent à #118 (T12) ; Roboto ne reste que dans `public/404.html`, que #113 (T8) refait avec les polices de la refonte et sans `bg.jpg`.
- Choix provisoire : cette pull request ne fait que le texte `<noscript>` (CALC-11-E1) et le nom de l'auteur (CALC-11-E2), et ferme CALC-11 ; #113 et #118 portent le reste.
- Question : d'accord pour fermer CALC-11 ainsi, ou le garder ouvert jusqu'à #113 et #118 ?
- Réponse : d'accord pour fermer CALC-11 ; #113 et #118 portent le reste.
- Suivi : Aucun : CALC-11 est fermé ; #113 (livré) et [#118](https://github.com/AIssoufi/calculator/issues/118) portent le reste.
