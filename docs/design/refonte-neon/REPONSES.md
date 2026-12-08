# Réponses au rapport d'écarts

Réponses du designer, le 2026-12-06, à `ECARTS.md`. Adam a demandé d'appliquer les recommandations du designer pour tout ce qui restait à trancher : chaque réponse ci-dessous est une décision, pas une proposition. Les identifiants sont ceux du rapport.

Ce qui a changé dans le dossier depuis le rapport :

* `design-system/` : jetons complétés (tailles, largeurs d'écran, couches, opacités, durées et quantités des effets, styles de titre), `components.css` passé entièrement sur les jetons, règles du README précisées, cinq fiches nouvelles (Switch, Menu, Kbd, Sheet, SharedCard), fiches Key, Display, Presence, Toast, Skeleton et Particles revues.
* `effets/sparks.js` : `destroy()`, `setIntensity()`, couleurs, durées et quantités lues dans les variables CSS, réglage système suivi en direct, aucune poussière ni boucle à l'intensité 0.
* `maquettes-source/` et `ecrans/` : 21 écrans corrigés, quatre nouveaux (Tablet, Landscape, SignInLater, Icons), captures refaites à la taille exacte de chaque écran, sans la barre de l'outil.
* `icones/` : favicon, icônes 192 et 512, icône Apple, version plein cadre pour le manifeste.
* `navigation.md` régénéré : tous les liens mènent à un écran dessiné ou à GitHub (95 après la mise à jour du soir).
* Décisions 0015 à 0018 révisées (ligne « Revised » en tête de chacune).

Quand ce fichier, le README du design system et une maquette divergent encore, l'ordre est : ce fichier, puis le README du design system, puis la fiche du composant, puis la maquette.

## Questions

| ID | Décision |
| --- | --- |
| Q1 | Accepté tel que proposé. Adam crée les applications Google, GitHub et Facebook au nom « Calculatrice » avec les adresses de retour de production et de l'alias d'aperçu fixe ; l'agent les note dans `docs/` avec les noms des secrets attendus. T11a ne commence pas sans elles. |
| Q2 | Hébergeur : « Cloudflare, Inc. (États-Unis), sur son réseau mondial ». Date : celle de la mise en ligne de T11a (la maquette affiche le 6 décembre 2026 comme exemple). Contact : `contact@issoufi.fr`. Les deux phrases à risque sont réécrites dans Privacy : « Nous ne gardons ni votre photo de profil, ni votre adresse IP » et « Seulement les cookies nécessaires à votre connexion, posés quand vous vous connectez. Sans compte, aucun cookie. » Better Auth est configuré pour que ce soit vrai (0017). |
| Q3 | Reporté après T11b. La partie e-mail reste masquée ; SignInLater montre l'écran complet pour plus tard. |
| Q4 | Précision du moteur, écriture française : `1,23456789013e+11`. Entiers sûrs écrits en entier jusqu'à 2^53. Moins U+2212, milliers en U+202F. Formateur maison sans `Intl` (R6). |
| Q5 | Pendant une coupure en session, la calculatrice devient locale ; ses résultats vont dans votre historique ; au retour, l'écran reprend l'état du serveur et rien n'est rejoué. ConnectionLost montre les deux moments ; bannière « Connexion perdue. Vos calculs continuent sur cet appareil. Nouvelle tentative dans 5 s. », toast « Reconnecté · écran de la session repris ». Inscrit dans 0016. |
| Q6 | 0016 fait foi. Textes corrigés dans Join, ErrorSession et Privacy. Le panneau « Historique de la session » montre les résultats reçus depuis votre arrivée. |
| Q7 | Comportements du moteur confirmés : = répété (`2 + 3 = =` donne 8), `2 + =` donne 2, ± sur une saisie vide donne `−0`, C après = et pendant une erreur, 9 chiffres au plus. Les maquettes jouables (Main, MainSignedIn, Collab) suivent maintenant ces règles. |
| Q8 | Accepté : le pied de page entre dans T2. |
| Q9 | Pas de `tokens-extra.css` : les valeurs manquantes sont maintenant des jetons du design system. Copier `tokens.css` tel quel. Une valeur encore absente se signale au journal avant d'être inventée. |
| Q10 | Pas de service worker dans cette refonte. README : « keeps working when the network drops ». |
| Q11 | Bouton Facebook masqué jusqu'à l'acceptation de la revue. SignIn (version livrée) n'a que Google et GitHub. |
| Q12 | « AC, tout effacer » et « C, effacer la saisie ». Maquettes et fiche Key corrigées. |
| Q13 | Retour arrière garde son rôle d'aujourd'hui : C puis AC, comme Échap. Affiché dans la liste des raccourcis (« C puis AC : Échap ou ⌫ »). Pas de suppression du dernier chiffre. |
| Q14 | Seuils `bp-compact` 600, `bp-wide` 960, `bp-short` 500 (hauteur). Écrans Tablet et Landscape ajoutés. Tests visuels à 390, 768, 1280 et 1520. |
| Q15 | Réglages livrés sans Son ni Vibration : la maquette Settings n'a plus que Effets. Un ticket viendra quand les sons seront définis. |
| Q16 | Livré : icônes (`icones/`, écran Icons), captures propres d'Invite et de Privacy (et de tous les écrans), SignIn sans e-mail, tablette et paysage. |
| Q17 | Couleurs globales : l'hôte en `ink`, les invités en `peer-1` à `peer-3` par ordre d'arrivée. Chez vous, vos touches gardent les couleurs de famille. |
| Q18 | Accepté : colonne `settings` dans T11b (0017 et 0018). |
| Q19 | Accordé d'avance : si Safari refuse le WebSocket avec `connect-src 'self'`, ajouter `wss://calculator.issoufi.fr`, et seulement cette source. Le noter au journal. |

## Écarts (E)

Toutes les propositions de la section 1 sont acceptées, avec ces précisions :

* E4 : le corps mesure `calc-width` (424px) en `border-box`, marge intérieure `space-6` comprise. Pas de `content-box`.
* E9 : accepté, le `h1` « Calculatrice » devient le libellé visible du logo.
* E15 : voir Q4.

## Manques (M)

| ID | Décision |
| --- | --- |
| M1, M2 | Voir Q14. Comparaison au pixel seulement à la largeur de la capture, contrôle de mise en page aux autres. |
| M3 | Textes donnés dans le README du design system (table des états de connexion) et dans les maquettes : recherche sans résultat (« Aucun calcul ne correspond à « 1250 » »), historique du compte illisible, connexion refusée (variante de SignIn dans Tweaks), lien de calcul illisible, retrait par l'hôte, fermeture après 30 minutes, reconnexion impossible (variantes d'ErrorSession). Bouton désactivé : `.e-btn:disabled` ou `aria-disabled="true"`. Partage système absent : bouton masqué. Session inexistante : variante « Session introuvable » d'ErrorSession. |
| M4 | Accepté : = répété affiche `8 + 3 =` ; ± après = vide l'expression ; C efface seulement l'opérande en cours ; Réutiliser vide l'expression ; un chiffre après une erreur repart d'une expression vide. L'opérateur reste magenta jusqu'au =. |
| M5 | Accepté tel que proposé (une ligne par = qui applique un opérateur, = répété compris, aucune pour `5 =` ni `2 + =` ; 500 lignes ; fuseau du navigateur ; recherche insensible aux espaces et à `.`/`,` ; note de 60 caractères ; actions au survol, au focus et à la sélection). |
| M6 | Accepté. Texte copié : « 1 250 × 12 % = 150 · TVA facture Dupont » (point médian, pas de parenthèses). Image PNG 1200 × 630 `calcul-150.png`. Interrupteur « Inclure la note » masqué sans note. Paramètre : `?c=` comme dans Share. |
| M7 | Fiches créées : Switch, Menu, Kbd, Sheet, SharedCard. Modale : `e-modal` suit le modèle dialog (README, Accessibilité). La carte image de Share reste propre à Share. |
| M8 | Voir Q9. |
| M9 | Voir Q15. |
| M10 | Accepté et écrit dans le README du design system (Accessibilité). |
| M11 | Champ « Votre prénom, vu par les invités » ajouté dans Invite. |
| M12 | CollabMobile a maintenant le bouton Historique et le lien GitHub. Un invité qui ouvre Inviter voit le lien et les participants, sans Retirer ni Terminer. Avatar à la place de « Se connecter » dans la feuille d'historique quand on est connecté. |
| M13 | Account : « connecté avec Google ». Pluriels accordés (« 1 place libre »). SignIn livré dessiné. |
| M14 | Livré, voir Q16. Couleur du thème et fond de démarrage `#05060d`. |
| M15 | Voir Q10. |
| M16 | Accepté tel que proposé : 503 servie par le Worker sur une navigation quand D1 ou l'API échouent, sans particules ; dans l'app, la pastille « Hors ligne » suffit. |
| M17 | Ajouté au design system : bloc `forced-colors` dans `components.css`, zoom à 200 % à tester. |

## Incohérences (I)

| ID | Décision |
| --- | --- |
| I1 à I5 | Voir Q7. Captures refaites : Mobile, Shared, CollabMobile et ConnectionLost montrent C. |
| I6, I7 | Voir Q4. |
| I8 | Paliers du DS, `result-md` sur desktop comme sur mobile au-delà de 9 caractères affichés (corrigé le soir, voir Q24). |
| I9 | `space-3` et 64px partout sur mobile ; Shared corrigé. |
| I10 | `key-size` est la hauteur d'une touche ; `calc-width` la largeur du corps en `border-box`. |
| I11 | « Un seul aplat ambre plein par écran » : règle réécrite. |
| I12 | Pastille dans l'en-tête de l'historique ; MainSignedIn corrigé. |
| I13 | Désactivés et mouvement réduit : ni poussière ni boucle (`sparks.js` corrigé). |
| I14 | Lien GitHub ajouté à Connecting, CollabMobile et Account ; lenteur à 2 s. Connecting garde l'anneau qui pulse : le DS a été aligné sur la maquette. |
| I15 | Voir Q6. |
| I16 | Voir Q5. |
| I17 | Voir Q17. |
| I18 | Groupe « Effets », « Ajouter ou modifier la note » partout, libellé `±`, `role="status"` sur le seul résultat, voir Q12. |
| I19 | Les textes des maquettes priment ; la règle du toast devient « court, sur une ligne ». « Touche non prise en compte » raccourci. |
| I20 | Réessayer, ou calculer seul en attendant. |
| I21 | Texte corrigé dans Error404. |
| I22 | Pas de squelette pour Shared. |
| I23 | Placeholder en `ink-muted` ; absence par désaturation et « · inactif », sans baisse d'opacité ; `line-strong` éclairci à `#6a73b3` pour passer 3:1 sur `bg-300`. |
| I24 | `components.css` n'a plus de valeur en dur (exceptions écrites dans le README) ; le DS parle de `components.css` ; `effects.ts` lit les variables CSS. |
| I25 | Confirmé : ne rien reprendre du `<helmet>`. |
| I26 | Captures refaites à la taille exacte des écrans. |
| I27 | Accepté : Raccourcis ouvre Réglages défilé jusqu'aux raccourcis (`#raccourcis`). |
| I28 | `dur-cursor`, linéaire ; Collab corrigé. |
| I29 | MobileHistory a l'en-tête de Mobile ; opérateur magenta jusqu'au =. |
| I30 | Après la connexion, retour à l'écran d'origine, donc à Join quand on en vient. |
| I31 | Voir Q18. |

## Risques (R)

Toutes les propositions de la section 5 sont acceptées. R1 a sa règle dans le DS (30 images par seconde pour la poussière sur un téléphone qui ne tient pas 60) ; R2 et R3 sont traités dans `sparks.js` et le DS (découpe du résultat) ; R11 et R12 sont dans 0015 révisée ; R13 dans 0017 ; R14 dans 0018 ; R15 : classe en `new_sqlite_classes` et alerte de quota, accepté.

## Tickets (T)

Découpage accepté : T7 fusionné dans T2, T11 coupé en T11a et T11b. T1 ne crée pas `tokens-extra.css` (Q9). T6 n'a ni Son ni Vibration (Q15). Avant de créer les tickets, relire ce fichier, le README du design system et les décisions révisées.

## Réponses au journal de l'implémentation

Réponses du designer, le 2026-12-06 au soir, aux entrées J1 à J34 et aux questions Q20 à Q27 d'`ECARTS.md` (état de `master` à `5963a28`). Les décisions de l'agent maître non citées ici sont confirmées telles quelles (J1, J3, J11, J12, J14, J15, J17, J19 à J24, J26, J28, J29, J31).

Ce qui a changé dans le dossier :

* `design-system/tokens.json` et `tokens.css` : quinze jetons nouveaux, listés ci-dessous.
* `design-system/components.css` : plus aucune des trois valeurs de J2 ; classe `e-ghost` ajoutée.
* `design-system/components/Ghost/` : fiche nouvelle. Fiche SegmentedControl corrigée (J10).
* `effets/sparks.js` : plus de valeur de design écrite en dur (J4) ; `ambient()` sans argument prend la bonne quantité selon la largeur (J5).
* Maquettes Main, MainSignedIn, Tablet, Error404, ErrorServer, Account, Privacy et Settings corrigées, poussière de toutes les maquettes alignée sur les jetons, captures refaites.
* Décision 0019 : une ligne changée (J6), sans toucher à la mention d'implémentation ajoutée par #123.

| Entrée | Réponse |
| --- | --- |
| Q20 | Accepté, avec un nom de plus. Jetons `ghost-size` (420px), `ghost-stroke` (1,5px), `ghost-ink` (`#2ef2ff2e`) et `ghost-sink` (110px, la hauteur dont le chiffre dépasse du bas : `bottom: calc(-1 * var(--ghost-sink))`) ; à droite, il dépasse de `space-6`. Le tout est dans la classe `e-ghost` et la fiche Ghost : même chaîne que le résultat, vide à 0 et au-delà de 5 caractères, `aria-hidden`, absent sous `bp-compact`, en paysage et en contraste forcé. T2 peut le livrer. |
| J2 | Jetons créés : `press-scale` (0.94), `icon-stroke` (1.75px), `sheet-max-height` (85vh). `components.css` les utilise. |
| J4 | Jetons créés : `life-shards` (900ms), `life-trail` (500ms), `delay-dissolve` (220ms), `delay-trail` (260ms), `trail-arc` (60px), `sample-step` (3px) ; la Dissolution lit `particle-clear-max`. Les vitesses, tailles et frottements restent des constantes nommées du module des effets, comme tu le proposais : ce sont des réglages de rendu, pas des choix de design. |
| J5 | Ta décision est la bonne. Les maquettes appellent maintenant `ambient()` sans quantité : 140 au-delà de `bp-compact`, 60 en dessous. `respectReducedMotion: false` reste dans les maquettes pour la seule présentation ; l'application suit le README. |
| J6 | 0019 révisée : deux canvas. |
| J7 | Ta décision est la bonne. Error404 et ErrorServer n'ont plus de particules ni de script, et « Réessayer » est un lien vers la même adresse. |
| J8 | Ta décision est la bonne. Main et MainSignedIn affichent « Calcul supprimé » avec Annuler. |
| J9 | Ta décision est la bonne. Le menu de MainSignedIn a Raccourcis clavier ; l'export reste dans Mon compte. |
| J10 | Fiche SegmentedControl corrigée : Effets seulement. |
| J13 | `components.css` a raison : les heures sont en `ink-faint`. L'usage d'`ink-muted` et d'`ink-faint` est corrigé dans `tokens.json`. |
| J16 | Pas de conflit : après =, le moteur ne laisse ni total ni opérateur en attente, donc `clearEntry` revient à l'état initial, comme la maquette. Pendant une erreur aussi. Le moteur décide, comme tu l'as écrit. |
| J18 | Corrigé : le README du design system ne parle plus de `bundle.css`, `tokens.json` dit « un seul aplat ambre plein », `navigation.md` compte ses liens lui-même. |
| J25 | Levé par Q20. |
| Q21 | Chiffres proportionnels pour Chakra Petch, comme les maquettes et les captures. Le README du design system ne promet plus `tabular-nums` que pour Sora et JetBrains Mono ; `tokens.json` dit « chiffres proportionnels » pour le résultat. Pas de retouche de la police. |
| Q22 | Accepté : `1e−7`, `−2,5e−8`, avec U+2212 aussi dans l'exposant. Écrit dans le README du design system. |
| Q23 | Accepté : `%` après = vide l'expression, comme ± ; un = suivant montre l'opération qu'il répète. |
| Q24 | Je corrige `REPONSES.md`, pas l'inverse : `result-md` **au-delà** de 9 caractères affichés, espaces comprises, comme le README, la fiche Display, la maquette et les captures. `1 250 000` (9 caractères) reste en `result-xl` ; `12 500 000` (10) passe en `result-md`. I8 est corrigé ci-dessus. |
| Q25 | Fait (voir J2) : `press-scale`, `icon-stroke`, `sheet-max-height`. Le contrôle de T1 peut retirer son exception pour `85vh`. |
| Q26 | Accepté : icônes Lucide `arrow-left`, `command` et `delete`. Account, Privacy et Settings sont corrigées, la fiche Kbd aussi. Rien à ajouter au sous-ensemble des polices. |
| Q27 | Accepté : U+202F reste, dessinée par la police de secours. Si T2 mesure un écart visible avec la capture Main, il le note au journal avec sa mesure, sans rien changer. |

Ces fichiers sont modifiés dans la copie de travail de `master`, sans commit. Ouvre une pull request de documentation pour les ajouter, comme pour CALC-106, avant de poursuivre T2. T2 recopie `tokens.css` dans `src/styles/` avec les jetons nouveaux.

## Réponses aux questions de T2

Réponses du designer, le 2026-12-06 à 21 h, aux questions Q28 à Q32 ouvertes par T2 (journal J35 à J43, branche `CALC-108`). Les décisions de J35, J36, J42 et J43 sont confirmées telles quelles.

| Question | Réponse |
| --- | --- |
| Q28 | Accepté. Style typographique `logo` : Chakra Petch 20/24, graisse 600, espacement `ls-logo` (0,04em), 18px (`fs-title`) sous `bp-compact` et en paysage ; classe `e-logo` dans `components.css`. Le site sert Chakra Petch 600 en plus (environ 7 Ko) ; la mention d'implémentation de 0019 le note. |
| Q29 | Accepté : en paysage, le clavier a la largeur de celui du corps, `calc-width` moins deux `space-6` (376px), ou la moitié de la page si elle est plus étroite. Maquette et capture Landscape refaites à cette largeur. |
| Q30 | Je garde l'écran des captures : `display-min` passe à **164px**, en `border-box` (`.e-screen` a maintenant `box-sizing: border-box`). Le corps garde ses 636px de haut et les captures Main et Tablet restent justes. Sur mobile et en paysage, pas de minimum : l'écran prend la hauteur de son contenu, comme tu l'as fait. |
| Q31 | Accepté : la page défile sur un téléphone court, sans rien couper ni cacher, touches à 64px. Écrit dans le README du design system (« Largeurs d'écran »). |
| Q32 | Tu avais raison : l'outil de capture n'atteignait pas Google Fonts. Les maquettes ne chargent plus rien chez Google : elles ont leurs propres polices (Chakra Petch 400, 500, 600 ; Sora 400 à 600 ; JetBrains Mono 400 et 500). Les 28 captures sont refaites aux mêmes tailles, polices chargées, **sans poussière** et avec un aléatoire à graine fixe pour les gerbes de l'écran Effects. Les tests visuels peuvent comparer les textes. |

Ces fichiers sont modifiés dans la copie de travail de `master`, sans commit. Ajoute-les par une pull request de documentation, puis reporte dans T2 : `tokens.css` recopié (jetons `display-min`, `fs-logo`, `lh-logo`, `fw-logo`, `ls-logo`), la classe `e-logo`, `box-sizing: border-box` sur l'écran, et les nouvelles captures pour `e2e/visual.spec.ts`.

## Réponses aux questions de T2 et T3 (suite)

Réponses du designer, le 2026-12-07 au matin, aux questions Q33 à Q41 (journal J44 à J59, branche `CALC-109`). Les décisions de J45, J48, J51, J52, J54, J56, J57 et J58 sont confirmées telles quelles.

| Question | Réponse |
| --- | --- |
| Q33 | Accepté. Jeton `bp-tall` (836px). Entre `bp-short` et `bp-tall` de haut, au-delà de `bp-compact` de large : desktop resserré, avec les marges et tailles que tu proposes (page en `space-2`, `main` sans marge, corps en `space-4`, touches à `key-size-mobile`, écran sans hauteur minimale). La règle est dans `components.css` et dans le tableau « Largeurs d'écran » du README. |
| Q34 | Accepté : « … » au début, la fin de l'expression reste. Règle `.e-screen__expr` dans `components.css` (`direction: rtl`, `text-overflow: ellipsis`, texte dans un `<bdi>`), écrite dans la fiche Display. |
| Q35 | Accepté : pointillés pour l'opérateur armé (et la touche d'un autre participant), trait plein pour le focus, qui l'emporte. Dans `components.css` et la fiche Key. |
| J47 | Reporté dans `components.css` : `.e-key--op.is-armed:focus-visible` garde `glow-cyan`. |
| Q36 | Accepté : `.e-key--eq:hover` garde `amber-soft`, dans `components.css` et la fiche Key. |
| Q37 | Accepté : on garde la maquette. Écrit dans la fiche Key : la lueur d'un focus peut se poser sur ses voisins tant que leur texte reste lisible. |
| Q38 | Accepté : gerbe ambre de `particle-function` points, dans la table « Particules et mouvement ». |
| Q39 | Accepté, avec ta formulation, dans « Performance » : 30 images par seconde sur les mises en page téléphone (plus étroites que `bp-compact` ou moins hautes que `bp-short`) et sur tout appareil qui ne tient pas 60. |
| Q40 | Décision qui revenait à Adam, prise sur ma recommandation comme il l'a demandé pour tout ce qui reste à trancher : T3 est accepté avec ses mesures (INP sous 88 ms, loin des 200 ms d'un INP « bon »). La mesure sur un vrai téléphone Android se fera quand Adam en aura l'occasion ; si l'écart s'y retrouve, un ticket le réduira (effets lancés une image après l'affichage du résultat). |
| Q41 | Accepté : en paysage, le balayage descend le long de la jonction verticale, les particules partent vers le clavier, la zone du résultat reste découpée. `effets/sparks.js` a maintenant `lineClear(rect, { vertical: true })` comme référence ; le ticket qui suit T3 le porte. |

Les fichiers modifiés sont dans la copie de travail de `master`, sans commit : `REPONSES.md`, le README, `tokens.json`, `tokens.css` et `components.css` du design system, les fiches Key et Display, les aperçus Key et Particles, `effets/sparks.js`, et les maquettes, dont l'expression est maintenant dans un `<bdi>` (Q34). Ajoute-les par une pull request de documentation, puis reporte `bp-tall`, les règles de `components.css` et le balayage vertical dans les tickets concernés. Les captures ne changent pas : aucune de ces règles ne touche leur taille.

## Réponses aux questions du desktop resserré

Réponses du designer, le 2026-12-07, aux questions Q42 et Q43 (journal J60 à J63). Les décisions de J62 et J63 sont confirmées.

| Question | Réponse |
| --- | --- |
| Q42 | Accepté : la règle de J45 vaut aussi pour le desktop resserré. L'écran garde la hauteur de son plus grand contenu, 122px (`space-4`, `lh-expr`, `space-1`, `lh-result-xl`, `space-3`), et la page demande 642px. Que 1280 × 633 défile de 9px et que le lien du pied de page dépasse un peu à 1024 × 600 est acceptable : les touches restent visibles et ne bougent plus. `components.css` écrit les deux hauteurs minimales en `calc()` sur les jetons, et le README dit 642px. |
| Q43 | Accepté : `space-2` en haut et en bas seulement, les marges de côté du desktop et de la tablette restent. Écrit dans le tableau « Largeurs d'écran ». |
| J62 | Reporté dans `components.css` : la requête du desktop resserré est en syntaxe d'intervalle, `(width > 600px) and (height > 500px) and (height < 836px)`. |

Fichiers modifiés dans la copie de travail de `master`, sans commit : `REPONSES.md`, le README, `tokens.json` et `components.css` du design system.

## Réponses aux questions de T4

Réponses du designer, le 2026-12-07, aux questions Q44 à Q51 (journal J64 à J95). Les décisions prises par T4 sans question, de J64 à J95, sont confirmées.

| Question | Réponse |
| --- | --- |
| Q44 | Accepté : « 30 déc. 2025 » pour un jour d'une autre année, « 3 déc. » pour l'année en cours, avec les abréviations usuelles des mois. Écrit dans la fiche HistoryItem. |
| Q45 | Autre choix que la recommandation : Copier met le nombre sous la forme qu'un tableur ou une autre calculatrice relit, sans espace des milliers, avec la virgule décimale et le signe moins ordinaire : `1250,75`, `-7,25`, `1,23456789013e+11`. Avec l'espace fine et le moins U+2212, un tableur français colle du texte, pas un nombre, et on copie un résultat surtout pour s'en resservir. La ligne reste lisible telle qu'elle s'affiche. Le clic sur le résultat de l'écran et Ctrl C de T6 copient le même texte. Écrit dans les fiches HistoryItem et Display ; la maquette Main le fait. |
| Q46 | Accepté : `.e-iconbtn.is-active:focus-visible { outline-color: var(--neon-cyan); }` est dans `components.css`, et la fiche IconButton le dit. |
| Q47 | Accepté : le toast se ferme avec la feuille, la suppression reste faite. Écrit dans les fiches Toast et Sheet. |
| Q48 | Accepté avec un autre texte, pour suivre la fiche Toast (une ligne, sans point final, une action) : « Historique indisponible · Recharger », icône `circle-alert` en `neon-red`, et « Recharger » recharge la page. Le toast reste `dur-undo`, comme tout toast avec une action. Ajouté au tableau « États de chargement et de connexion » du README et à la fiche Toast ; `circle-alert` rejoint la liste des icônes, et « Copie impossible » (J77) la liste des textes. |
| Q49 | Accepté : le survol n'ouvre plus les actions, il éclaire seulement la ligne (`bg-300`). Les actions s'ouvrent quand la ligne est sélectionnée, par un appui à la souris ou au doigt, et au focus du clavier. Les règles de J82 sur le focus donné par un appui peuvent se simplifier d'autant. Écrit dans la fiche HistoryItem et dans `components.css` (`.e-hist-item:hover`). |
| Q50 | Accepté : la puce s'appelle comme elle s'écrit, « Ajouter une note » ; le bouton « Note » d'une ligne garde « Ajouter ou modifier la note ». Écrit dans les fiches Display et HistoryItem. |
| Q51 | Accepté : nouveau jeton `bp-tall-phone` (650px). La puce et la note s'affichent sur un téléphone en portrait d'au moins 650px de haut et dans toute fenêtre plus large d'au moins `bp-tall` ; elles sont cachées en paysage, sur un téléphone plus bas et dans le desktop resserré. `components.css` le fait avec `@media (height < 650px), (width > 600px) and (height < 836px)` sur `.e-screen .e-chip` et `.e-screen__note`. |

Ce qui change aussi dans le design system, pour suivre ces réponses et le journal de T4 :

1. `components.css` décrit la note sous le résultat, `e-screen__note` : `neon-amber`, une ligne coupée par « … », à la hauteur de la puce (`control-sm`) et à `space-1` sous le résultat, pour que rien ne bouge quand la note remplace la puce (J92). La marge de la puce passe dans `components.css` (`.e-screen .e-chip`) : la maquette Mobile la mettait à 8px, les autres à 4px ; c'est `space-1` partout.
2. `components.css` met l'heure d'une ligne sélectionnée en `ink-muted` (J75).
3. Les fiches Toast et Sheet disent ce que T4 a décidé : focus à « Fermer » à l'ouverture de la feuille (J86), toast de la page en haut dans les fenêtres plus basses que `bp-tall` (J84).
4. `tokens.json` et `tokens.css` ont `bp-tall-phone`.

Maquettes : la puce quitte la maquette Landscape, et les maquettes Main, MainSignedIn, Mobile et Tablet utilisent les classes au lieu de styles écrits à la main. Les captures Mobile (la puce remonte de 4px) et Landscape (sans la puce) sont refaites ; les autres ne changent pas.

Fichiers modifiés dans la copie de travail de `master`, sans commit : `REPONSES.md` ; dans le design system, le README, `tokens.json`, `tokens.css`, `components.css`, les fiches HistoryItem, Display, Toast, Sheet et IconButton, et l'aperçu Display ; les maquettes de `maquettes-source/` ; les captures `ecrans/Mobile.png` et `ecrans/Landscape.png`.

## Réponses aux questions de #140

Réponses du designer, le 2026-12-07, aux questions Q52 à Q54 (journal J96 à J100). Les décisions de J96 et J99 sont confirmées.

| Question | Réponse |
| --- | --- |
| Q52 | Accepté : l'heure d'une ligne survolée passe en `ink-muted`, comme celle d'une ligne sélectionnée. `components.css` regroupe les deux cas sur une règle, et la fiche HistoryItem le dit. |
| Q53 | Accepté. Sur un téléphone en portrait, le toast de la page va en haut, au milieu de l'en-tête. En paysage, il va en bas de la colonne de l'écran, à gauche du clavier, par-dessus le lien « Code source sur GitHub ». Il ne dépasse jamais la fenêtre : `.e-toast` a `max-width: calc(100vw - 2 * var(--space-4))` et `flex-wrap: wrap`, si bien qu'à 320px l'action passe à la ligne sous le texte. La fiche Toast donne maintenant la place du toast pour chaque fenêtre dans un tableau, à la place de « au-dessus de la calculatrice sur mobile », qui se lisait de deux façons. |
| Q54 | Accepté, c'était un oubli : `.e-screen__note` a `max-width: 100%` dans `components.css`. La note garde son début et finit par « … ». La fiche Display le précise. |

Les maquettes changent seulement d'adresse de feuille de style (nouvelle version de `components.css` dans le canevas) ; les captures ne changent pas, aucune ne montre ces trois cas.

Fichiers modifiés dans la copie de travail de `master`, sans commit : `REPONSES.md` ; dans le design system, `components.css` et les fiches Toast, HistoryItem et Display ; les maquettes de `maquettes-source/`.

## Réponses aux questions de #143 et #111

Réponses du designer, le 2026-12-07, aux questions Q55 à Q66 (journal J101 à J122). Toutes les recommandations sont acceptées.

| Question | Réponse |
| --- | --- |
| Q55 | Accepté : en paysage aussi, le toast de la page va en haut de la colonne, au milieu de l'en-tête. Une seule règle pour tous les téléphones. Le tableau de la fiche Toast est corrigé. |
| Q56 | Accepté. La carte d'un calcul partagé reste au-dessus du corps là où les deux tiennent sans défiler. Ailleurs (téléphone en portrait de moins de 844px de haut, desktop resserré, paysage de moins de 390px de haut), elle se pose par-dessus le haut de l'écran de la calculatrice jusqu'à sa fermeture : le clavier reste entier et ne bouge pas. Sur desktop, le haut du panneau de l'historique reste aligné sur le haut du corps. Écrit dans la fiche SharedCard. |
| Q57 | Accepté : le résultat en `history-result` à la suite de l'expression, comme la maquette. La fiche SharedCard est corrigée. |
| Q58 | Accepté : à l'affichage de la carte, les effets de `=` (Ligne effacée, puis l'Onde partant de `=`), rien avec les effets désactivés ou le mouvement réduit. Le tableau des effets du README et la fiche SharedCard le disent ; la maquette Shared fait partir l'onde de `=`. |
| Q59 | Accepté : l'historique garde la valeur entière d'un nombre repris d'un résultat (jusqu'à 17 chiffres significatifs), l'affiche arrondie à 12 chiffres et la porte telle quelle dans le lien. C'est bien un ticket à part ; en attendant, la fenêtre Partager reste comme tu l'as livrée (J116). |
| Q60 | Accepté : « Partage indisponible · Recharger » (`e-toast--error` avec action), « Image impossible à enregistrer » et « Partage impossible » (`e-toast--error`), rien quand la personne ferme le menu du système. Ajoutés au tableau des états du README et à la fiche Toast. |
| Q61 | Accepté avec les styles existants pour la carte, et trois jetons : `modal-width-wide` (560px), `share-card-height` (200px) et `share-link-min` (160px, en dessous « Copier le lien » passe sous le champ). `modal-width` ne parle plus de Partager. Dans la carte, le nom de l'app en `fs-label` avec `ls-logo`, et le résultat en `result-xl` avec le halo ambre. La maquette et la capture Share sont refaites à ces tailles. |
| Q62 | Accepté : l'image de 1 200 × 630 est la carte à l'échelle de sa largeur, chaque élément ancré à son coin ; la hauteur en plus agrandit le vide du milieu. Écrit dans la nouvelle section « Partager un calcul » du README. |
| Q63 | Accepté : ni étincelles ni gerbe dans la carte. La maquette Share les retire. |
| Q64 | Accepté : `.e-hist-item__actions` espace ses actions de `space-1` et passe à la ligne ; le dernier bouton, Supprimer, garde `margin-left: auto`, si bien qu'il reste à droite, seul sur sa ligne quand les six ne tiennent pas. La maquette MobileHistory perd son `gap: 2px` écrit à la main. Captures HistRow et MobileHistory refaites. |
| Q65 | Accepté : pas de toast après « Partager… ». La maquette Share le retire. |
| Q66 | Accepté : « Le lien contient le calcul, rien d'autre. Aucun compte n'est nécessaire pour l'ouvrir. » sans note dans le lien, et pas de ligne sans lien. La maquette Share change la phrase avec « Inclure la note ». |

Le README du design system a une nouvelle section, « Partager un calcul », qui décrit la fenêtre : largeur, carte, image, place du lien, toasts et phrase du bas.

Fichiers modifiés dans la copie de travail de `master`, sans commit : `REPONSES.md` ; dans le design system, le README, `tokens.json`, `tokens.css`, `components.css`, les fiches Toast, SharedCard et HistoryItem ; les maquettes de `maquettes-source/` ; les captures `ecrans/Share.png`, `ecrans/HistRow.png` et `ecrans/MobileHistory.png`.

## Réponses aux questions de #118 et #112

Réponses du designer, le 2026-12-07, aux questions Q67 à Q69 (journal J123 à J134). Les trois recommandations sont acceptées, et les décisions prises sans question sont confirmées.

| Question | Réponse |
| --- | --- |
| Q67 | Accepté : `docs/features.md`, en tête du tableau « Documentation ». Reporté dans `readme/README.md`, avec la même ligne que le README racine. |
| Q68 | Accepté : le panneau Réglages fait 432px, `modal-width` moins deux `space-6`, comme la capture. Pas de jeton à part ; l'usage de `modal-width` dans `tokens.json` le dit. |
| Q69 | Accepté : le panneau se ferme et le toast « Réglages indisponibles · Recharger » s'affiche (`e-toast--error` avec action). Ajouté au tableau des états du README et à la fiche Toast. |

Reportés dans le design system, comme le journal le demandait :

1. J122 et J130 : dans `components.css` et les fiches Switch et SegmentedControl, l'anneau `neon-cyan` au focus du clavier d'un switch allumé et d'un segment pressé, la lueur au focus d'un segment, et le contraste forcé (pastille `CanvasText` ou `Highlight`, pilule en `CanvasText`, segment pressé en `SelectedItem` et `SelectedItemText`). La fiche SegmentedControl décrit aussi la gerbe d'aperçu de J129.
2. J131 : la fiche Kbd ne met plus d'`aria-label` sur la `kbd` ; le nom de la touche est un texte caché à l'écran.
3. J124 : la fiche Display décrit le bouton « Copier le résultat ».

Les captures ne changent pas.

Fichiers modifiés dans la copie de travail de `master`, sans commit : `REPONSES.md`, `readme/README.md` ; dans le design system, le README, `tokens.json`, `components.css`, les fiches Switch, SegmentedControl, Kbd, Display et Toast ; la maquette Settings (`maquettes-source/Settings.dc.html`), dont la touche Retour arrière suit la nouvelle fiche Kbd.

## Réponses aux questions de #148, #157 et de la relecture

Réponses du designer, le 2026-12-08, aux questions Q70 à Q75 (journal J135 à J141). Les six recommandations sont acceptées.

| Question | Réponse |
| --- | --- |
| Q70 | Accepté : dans `components.css`, le contour transparent est sur `.e-seg button:focus-visible` seulement, le segment pressé du contraste forcé a `box-shadow: none`, et `.e-seg button[aria-pressed="true"]:focus-visible` prend le contour `Highlight`, comme l'app. |
| Q71 | Accepté : sur un téléphone en portrait, la carte tient au-dessus du corps dès `bp-tall`, la même hauteur que la mise en page. La fiche SharedCard le dit. |
| Q72 | Accepté : en paysage, la carte se pose toujours par-dessus le haut de la colonne de l'écran, `space-2` sous l'en-tête, sans seuil. |
| Q73 | Accepté : la carte finit `space-2` au-dessus des touches, ou part du haut de l'en-tête quand la place manque ; les outils de l'en-tête restent au-dessus d'elle. Deux jetons : `z-shared-card` (2) pour la carte et `z-header` (3) pour les outils de l'en-tête, entre `z-content` et `z-cursor`. Pas de carte compacte : le cas reste rare et la carte se ferme d'un geste. |
| Q74 | Accepté : jeton `bp-shared-card` (870px). Sous cette hauteur, la carte se pose par-dessus l'écran d'une tablette ou d'un desktop ; au-dessus, elle reste au-dessus du corps, et à 1440 × 900 le pied de page défile. |
| Q75 | Accepté, texte proposé repris mot pour mot. `readme/sources/workflow.html` et `readme/images/workflow.png` décrivent maintenant la session maître, les sessions de ticket qui mergent elles-mêmes et la vérification dans un navigateur, et l'encart de passage de relais parle de `docs/deviations/`. Le paragraphe et le texte alternatif sont dans `readme/README.md` ; reporte-les, avec l'image, dans le README racine. |

La fiche SharedCard donne maintenant la place de la carte dans un tableau, pour chaque fenêtre.

Fichiers modifiés dans la copie de travail de `master`, sans commit : `REPONSES.md`, `readme/README.md`, `readme/images/workflow.png`, `readme/sources/workflow.html` ; dans le design system, le README, `tokens.json`, `tokens.css`, `components.css`, les fiches SharedCard et Key ; la maquette `Error404.dc.html` et sa capture.
