# Calculatrice Étincelle

Le système visuel de la calculatrice de calculator.issoufi.fr. Une calculatrice n'a que quelques boutons : tout le caractère passe par la lumière et le mouvement. L'interface est un instrument posé dans le noir, ses touches s'allument au contact et chaque calcul libère des particules, dans l'esprit des jeux musicaux et lumineux comme Tetris Effect. Ce document est la référence unique : toute valeur utilisée dans le code (couleur, taille, durée, nombre de particules) doit venir d'un jeton de `tokens.json`, jamais d'une valeur écrite à la main. Seules exceptions : 0, les filets de 1px, les anneaux et décalages de focus de 2px, et les pourcentages. Quand une maquette et ce document divergent, ce document gagne.

## Principes

1. **Le noir d'abord.** Le fond reste presque noir pour que la lumière ait de la valeur. On n'éclaire que ce qui vient d'être touché ou ce qui attend une action.
2. **Une famille, une couleur.** Les chiffres sont cyan, les opérateurs magenta, le résultat ambre. Une couleur ne change jamais de sens d'un écran à l'autre.
3. **Le geste a une conséquence visible.** Chaque appui produit un retour lumineux proportionnel à son importance : petite gerbe pour un chiffre, anneau pour un opérateur, explosion pour le résultat.
4. **L'effet ne gêne jamais le calcul.** Les particules ne passent jamais devant le résultat au moment où il s'affiche, ne retardent aucune saisie et s'éteignent entièrement quand l'utilisateur le demande.

## Couleurs

Un seul thème, Néon. Un thème clair affaiblirait l'effet néon ; il n'est pas prévu dans cette version.

| Rôle | Jeton | Où |
| --- | --- | --- |
| Fond de page | `bg-000` | Derrière tout, sous le champ de particules ambiant |
| Corps et panneaux | `bg-100` | Calculatrice, historique, feuilles |
| Touches au repos | `bg-200` | Toutes les touches, cartes d'historique |
| Touche pressée, champs | `bg-300` | État pressé, recherche, saisie de note |
| Chiffres | `neon-cyan` | 0 à 9, virgule, focus clavier |
| Opérateurs | `neon-magenta` | ÷ × − +, opérateur armé |
| Résultat | `neon-amber` | Touche =, bouton principal, balayage du résultat |
| Confirmation | `neon-lime` | Copié, lien copié, note enregistrée |
| Erreur | `neon-red` | Division par zéro, Supprimer |

Règles :

* Un seul aplat ambre plein par écran : le bouton principal ou la touche = pressée. Les états ambre doux (`amber-soft`, notes, puce « Ajouter une note », touche = au repos) ne comptent pas. Si un bouton principal ambre apparaît dans une modale, la touche = passe derrière le voile `scrim`.
* Les fonds teintés (`cyan-soft`, `magenta-soft`, `amber-soft`, `red-soft`) servent uniquement aux états. Pas de grand aplat néon plein, sauf la touche = pressée.
* Le texte posé sur un aplat néon plein est toujours `on-neon`.
* Les familles se distinguent aussi par leur position et leur libellé, jamais par la couleur seule.

## La lueur néon

La lueur est une ombre en trois couches, déjà prête dans les jetons `glow-cyan`, `glow-magenta`, `glow-amber` et `glow-red` : un filet net de 1px, un halo proche, un halo large. Au repos, une touche n'a que son bord `line-strong` ; la lueur de sa famille s'allume à l'appui pendant `dur-press` puis s'éteint en `dur-release`. Seule la touche = garde une lueur ambre douce au repos, pour être trouvée sans chercher.

Pour le texte néon (libellé d'un opérateur, symbole du résultat), on utilise `text-shadow: 0 0 var(--space-3)` dans la couleur de halo de la famille (`magenta-glow`, `amber-glow`, `ink-glow`, `red-glow`), jamais de `filter: blur()`. En contraste forcé (`forced-colors: active`), les lueurs disparaissent : chaque contrôle garde un contour système, et le focus un contour `Highlight` de 2px.

## Typographie

Trois familles servies par le site lui-même en `woff2`, limitées au sous-ensemble latin et aux graisses utilisées, avec `font-display: swap` (la Content-Security-Policy du site ne charge rien d'extérieur) : Chakra Petch pour les chiffres (allure d'écran de jeu, chiffres carrés), Sora pour l'interface, JetBrains Mono pour les expressions et les heures. Sora et JetBrains Mono affichent leurs chiffres avec `font-variant-numeric: tabular-nums`, pour que les heures et les expressions s'alignent. Chakra Petch n'a pas de chiffres tabulaires : le résultat garde ses chiffres proportionnels, comme dans les maquettes ; il est aligné à droite, si bien que seule la partie gauche bouge pendant la saisie.

Le sous-ensemble des polices n'a pas l'espace fine U+202F des milliers, qu'aucune des trois familles ne dessine : le navigateur la prend dans sa police de secours, ce qui est accepté. Les symboles absents des polices (flèche ←, ⌘, ⌫) ne s'écrivent jamais en texte : ils s'affichent avec les icônes `arrow-left`, `command` et `delete`.

Le résultat utilise `result-xl` et passe à `result-md` dès qu'il dépasse 9 caractères affichés (10 et plus, espaces des milliers comprises : `1 250 000` reste en `result-xl`, `12 500 000` passe en `result-md`), sur desktop comme sur mobile, puis réduit encore par paliers de 4px jusqu'à 28px plutôt que de couper le nombre. Chaque style existe aussi en variables (`--fs-<style>`, `--lh-<style>`, `--fw-<style>`).

Le sous-ensemble des polices doit contenir, en plus du latin de base : l'espace fine insécable U+202F, le moins U+2212, `× ÷ ± … ’ « » ·` et les lettres accentuées du français.

## Espacements, rayons, tailles

L'échelle d'espacement tient en neuf pas, de `space-1` à `space-16` ; une valeur intermédiaire d'une maquette s'arrondit au pas le plus proche. La gouttière entre touches est toujours `space-3`, sur desktop comme sur mobile, et une touche mobile ne descend jamais sous `key-size-mobile`, sauf en paysage sous 384px de haut (voir plus bas). Toutes les touches ont le rayon `radius-key`, y compris le 0 double et le =. Le corps de la calculatrice mesure `calc-width` en `border-box` (376px de contenu et `space-6` de marge intérieure), prend `radius-xl`, l'écran `radius-lg`. Aucun bouton n'a une zone cliquable inférieure à `hit-min`.

## Largeurs d'écran

| Largeur | Mise en page |
| --- | --- |
| Sous `bp-compact` (600px) | Mobile : pas de corps, touches posées sur le fond, historique en feuille, en-tête avec Calculer à plusieurs, Réglages, Historique. |
| De `bp-compact` à `bp-wide` (960px) | Tablette : corps desktop centré, historique en feuille, en-tête complet. |
| Au-delà de `bp-wide` | Desktop : panneau d'historique à côté du corps. |
| Au-delà de `bp-compact`, hauteur entre `bp-short` et `bp-tall` (836px) | Desktop resserré, pour une fenêtre de portable : `space-2` en haut et en bas de la page (les marges de côté restent celles du desktop et de la tablette), `main` sans marge, corps en `space-4`, touches à `key-size-mobile`. L'écran garde la hauteur de son plus grand contenu, une expression au-dessus d'un résultat en `result-xl` (122px), pour que les touches ne bougent pas au premier opérateur. La page demande 642px. |
| Hauteur sous `bp-short` (500px) | Téléphone en paysage : écran à gauche, clavier à droite, sans corps. |

La puce « Ajouter une note » et la note sous le résultat ne s'affichent que là où l'écran les tient sans pousser les touches : téléphone en portrait d'au moins `bp-tall-phone` (650px) de haut, fenêtre plus large d'au moins `bp-tall` de haut. Ailleurs, « Note » dans la ligne de l'historique reste le chemin (fiche Display).

Quand la hauteur manque sur un téléphone court en portrait (sous environ 610px), la page défile : rien n'est coupé ni caché, les touches gardent `key-size-mobile`. En paysage sous 384px de haut, les touches perdent de la hauteur pour que les cinq rangées tiennent dans la fenêtre visible (`100dvh`), jamais sous `hit-min` : 62px à 667 × 375, 51px à 568 × 320. Leur largeur, la gouttière et les marges ne changent pas ; plus bas encore, la page défile. En paysage, le clavier a la largeur de celui du corps (`calc-width` moins deux `space-6`, 376px), ou la moitié de la page si elle est plus étroite. L'écran a `display-min` de hauteur sur desktop et tablette, en `border-box` ; sur mobile et en paysage, il garde la hauteur de son plus grand contenu (une expression au-dessus d'un résultat en `result-xl`), pour que le clavier ne bouge jamais sous le doigt.

Le logo « Calculatrice » est le titre `h1` de la page, au style `logo` (Chakra Petch 600, 20px, espacé de `ls-logo`), 18px sous `bp-compact` et en paysage, précédé du signe du logo en `logo-mark` à `space-3` du nom, `logo-mark-compact` à `space-2` sous `bp-compact` et en paysage (section Logo).

Derrière la calculatrice, le nombre affiché se répète en contour géant : le chiffre fantôme (`e-ghost`, fiche Ghost). Il suit le résultat, n'est jamais lu (`aria-hidden`), et disparaît sous `bp-compact`, en paysage et en contraste forcé.

Les tests visuels se font à 390, 768, 1280 et 1520px de large pour la mise en page ; la comparaison au pixel se fait avec chaque capture, à la taille de la capture.

## Particules et mouvement

Les effets sont dessinés dans deux canvas plein écran, `z-ambient` sous la calculatrice pour la poussière et `z-fx` au-dessus pour les gerbes, en mode de fusion additif (`globalCompositeOperation = "lighter"`). Chaque particule est un point brillant doublé d'un halo plus large et plus faible. Le canvas des gerbes découpe la zone du résultat (`clip`) pendant `dur-sweep` et la vie des particules du = : aucune particule ne passe devant le résultat qui s'affiche. Toutes les durées, quantités et couleurs se lisent dans les variables CSS au démarrage (`getComputedStyle`), une seule source pour le CSS et le script.

| Effet | Déclencheur | Recette |
| --- | --- | --- |
| Gerbe | Chiffre, virgule | `particle-digit` points cyan partant du point d'appui, cône vers le haut, vie `life-digit` |
| Étincelle | AC, C, ±, % | `particle-function` points ink, petite explosion circulaire, vie `life-function` |
| Anneau | ÷ × − + | `particle-operator` points magenta répartis sur un cercle qui s'élargit, vie `life-operator` |
| Ligne effacée | = , et l'ouverture d'un calcul partagé | Balayage horizontal ambre le long de la jonction entre l'écran et le clavier en `dur-sweep`, puis `particle-equals` particules sur toute la ligne, quatre couleurs, vie `life-equals` ; le résultat, juste au-dessus, rebondit avec `ease-spring` et reste lisible. En paysage, le balayage descend le long de la jonction verticale entre l'écran et le clavier (`lineClear(rect, { vertical: true })`), et les particules partent vers le clavier. Un = qui ne lance aucun calcul fait seulement une gerbe ambre de `particle-function` points. |
| Dissolution | AC avec un nombre affiché | Les pixels des chiffres sont échantillonnés tous les 3px et tombent en poussière, plafond `particle-clear-max` |
| Éclats | Erreur | `particle-error` éclats rouges avec gravité, l'écran tremble 3 fois sur `shake-distance` en `dur-shake` |
| Onde | Tout appui | Une onde circulaire repousse la poussière ambiante (`particle-ambient`, `particle-ambient-mobile` sous `bp-compact`) sur `wave-radius` en `dur-wave` |
| Envol | Calcul ajouté à l'historique | `particle-trail` points en arc du résultat jusqu'à la nouvelle ligne de l'historique |

Réglage Effets : **Plein** (×1), **Doux** (×0,4, pas de dissolution), **Désactivés** (aucune particule ni poussière, boucle d'animation arrêtée, seule la lueur des touches reste). Si `prefers-reduced-motion: reduce` est actif, la valeur par défaut est Désactivés, le tremblement d'erreur est remplacé par la lueur `glow-red`, et un changement de ce réglage système en cours de visite est pris en compte aussitôt.

Performance : plafond `particle-max-live`, densité de pixels limitée à `particle-max-dpr`, boucle arrêtée quand l'onglet est caché. En Plein et Doux, la poussière tourne en continu ; si un téléphone ne tient pas 60 images par seconde avec la poussière, elle passe à 30 images par seconde. Une saisie au clavier déclenche l'effet depuis le centre de la touche correspondante. Le moteur s'arrête proprement (`destroy()`), sans écouteur laissé derrière lui. La poussière tourne à 30 images par seconde sur les mises en page téléphone (plus étroites que `bp-compact` ou moins hautes que `bp-short`) et sur tout appareil qui ne tient pas 60 images par seconde.

## Contenu et formats

L'interface parle français, au vouvoiement implicite des libellés courts (« Copier le résultat », « Ajouter une note »). Les nombres s'affichent au format français : espace fine insécable U+202F pour les milliers, virgule décimale (`1 250,75`), moins U+2212 pour tout nombre négatif, saisi ou calculé, et pour un exposant négatif (`1e−7`, `−2,5e−8`). Les grands nombres gardent la précision du moteur et s'écrivent avec une virgule : `1,23456789013e+11`. Le format se fait à l'affichage seulement, dans un formateur maison sans `Intl`, partagé par l'application et le serveur. La touche décimale affiche « , » ; le clavier accepte « . » et « , ». Un toast tient sur une ligne, sans point final ; les pluriels s'accordent (« 1 place libre », « 3 places libres »).

| À écrire | À éviter |
| --- | --- |
| Copié | Copié avec succès ! |
| Lien copié | Le lien a été copié dans le presse-papier |
| Erreur | Error, NaN, Infinity |
| Aucun calcul pour l'instant | Rien à afficher ici :( |
| Code source sur GitHub | Réalisé par… |

## Collaboration en direct

Une session partagée réunit jusqu'à quatre personnes sur **une seule calculatrice**. Chacun voit le curseur des autres, leurs touches s'allument et leurs particules partent dans leur couleur. Les appuis sont appliqués dans l'ordre où le serveur les reçoit ; l'écran est commun. Chaque participant garde les résultats de la session dans son propre historique, local ou synchronisé ; le panneau « Historique de la session » montre les calculs faits depuis son arrivée.

| Élément | Règle |
| --- | --- |
| Couleurs des participants | Globales à la session : l'hôte en `ink`, les invités en `peer-1`, `peer-2`, `peer-3` dans l'ordre d'arrivée. Chez vous, vos propres touches gardent les couleurs de famille ; les autres vous voient dans votre couleur de session. |
| Curseur distant | Flèche dans la couleur du participant, étiquette avec son prénom, lissée sur `dur-cursor`. Après `dur-away` (5 s) sans mouvement, sa couleur s'éteint (`is-away`) et l'étiquette devient « Sarah · inactif », sans baisser le contraste du texte. Il disparaît quand son pointeur quitte la calculatrice ou que son onglet est caché (#291). |
| Touche pressée par un autre | Classe `is-peer` avec `--peer` égal à sa couleur ; ses particules prennent cette couleur. |
| Initiale sur la touche | Un écran sans survol (`hover: none`) ne dessine aucun curseur. L'initiale d'un participant s'affiche sur la touche qu'il presse, dans un petit disque à `space-1` du coin, chaque fois qu'aucun curseur ne le nomme sur votre écran : toujours sur téléphone ou tablette tactile, et sur ordinateur pour quelqu'un dont le curseur n'est pas sur la calculatrice. Elle reste le temps où la touche est allumée (`dur-release`) et n'est pas lue par les lecteurs d'écran (#290). |
| Dernière touche | En haut à gauche de l'écran : l'avatar et le prénom dans sa couleur (« Sarah »), ou « Vous » en `ink-muted` avec votre avatar contouré (`e-avatar--me`). À `space-4` du bord et `space-3` du haut sur ordinateur, `space-2` sur téléphone, `space-2` entre l'avatar et le prénom ; jamais lu par les lecteurs d'écran (#289). |
| Présence | Pile d'avatars dans la barre du haut, le vôtre en dernier avec `e-avatar--me`. Pastille « En direct » (`e-pill--live`). |
| Historique partagé | Chaque ligne porte l'avatar de la personne qui a tapé =. |
| Droits | « Peut calculer » ou « Peut regarder » (pastille « Lecture seule » pour l'invité concerné, touches inactives). L'hôte saisit son prénom en créant la session, peut retirer quelqu'un ou terminer la session ; un invité qui ouvre Inviter voit le lien et les participants, sans Retirer ni Terminer. |
| Création | « Calculer à plusieurs » ouvre Inviter avec le lien déjà affiché, mais la session n'existe qu'au premier envoi du lien (« Copier le lien », « Envoyer l'invitation… », Entrée dans le prénom, focus dans le lien). Sans prénom, le lien ne sort pas. Fermer Inviter avant abandonne la session ; « Terminer la session pour tout le monde » n'apparaît qu'une fois la session créée (#279). |
| Écran au départ | La session commence sur une calculatrice vide, à 0 ; les calculs passés de l'hôte restent dans son historique (#284). |
| Vue invité | Inviter dit « Toute personne qui a ce lien rejoint la calculatrice d'Adam. Elle voit votre curseur et vos calculs, vous voyez les siens. » et « Le lien cesse de fonctionner dès qu'Adam termine la session. Personne n'a besoin de compte pour rejoindre. », avec l'élision (« d'Hugo »). En-tête : « Session d'Adam · 2 participants », ou « Session partagée · 2 participants » sans l'hôte (#281). |
| Places libres | « 1 place libre », « 2 places libres » ; la ligne disparaît quand la session est pleine, la légende « Participants · 4 sur 4 » suffit (#282). |
| Textes sans genre | Fin de session : « Sarah verra « Cette session est terminée ». Les calculs restent dans votre historique. », « Sarah et Karim verront… », ou seulement la seconde phrase sans invité (#280). |
| En-tête selon la place | Téléphone en portrait : disposition de CollabMobile. Paysage : « Inviter » et « Quitter la session » en boutons icônes de 44 px, sans Réglages ni résumé. Sous 960 px de large : « Raccourcis clavier » quitte l'en-tête, Inviter et Quitter deviennent des icônes, le résumé disparaît. Le résumé se coupe en premier (points de suspension) ; avec quatre participants, les outils passent sur une seconde ligne (#283). |
| Panneau « Historique de la session » | Sur ordinateur seulement (sur téléphone, le bouton Historique ouvre la feuille habituelle). Pas de pastille : l'état de la connexion se lit dans l'en-tête, « Synchronisé » reste réservé à l'historique d'un compte. Note sous les calculs, après « Chaque calcul garde l'initiale de la personne qui a tapé =. » : pour l'hôte, « Sarah peut calculer ; vous pouvez changer ses droits depuis Inviter. », « Les invités peuvent calculer ; vous pouvez changer leurs droits depuis Inviter. », « Les invités peuvent regarder ; … » ou « Certains invités peuvent calculer, d'autres regarder ; … » ; pour un invité, « Adam choisit qui peut calculer. ». La liste couvre les calculs depuis l'arrivée de l'onglet et survit à un rechargement ; vide, elle dit « Aucun calcul pour l'instant ». Mêmes actions que l'historique, sans groupes par jour ni recherche (#294). |
| Lecteurs d'écran | Seuls les résultats et les erreurs sont annoncés, jamais les touches des autres ni le prénom de qui tape. |

Le calcul ne dépend jamais du réseau quand on est seul. En session, une touche s'allume tout de suite chez vous ; si le serveur la refuse, elle reprend son état avec une petite secousse. Si la connexion se coupe, la calculatrice devient locale : vos calculs continuent sur l'appareil et vont dans votre historique ; au retour, l'écran reprend l'état de la session et rien n'est rejoué.

## Comptes et synchronisation

Le compte est facultatif : sans compte, l'historique reste sur l'appareil. La connexion se fait sans mot de passe : avec Google ou GitHub (#258), ou par un lien reçu par e-mail. Les boutons de comptes externes viennent en premier, dans cet ordre, puis le séparateur « ou par e-mail », puis le champ e-mail et le bouton principal. Version livrée d'abord : Google et GitHub seulement, Facebook étant abandonné (#258) ; l'e-mail arrive quand son envoi est choisi. Les réglages (effets) se synchronisent avec l'historique si l'interrupteur de Mon compte est activé. À la première connexion, les calculs de l'appareil sont proposés à l'import dans le compte. L'état de synchronisation est une pastille dans l'en-tête de l'historique :

| État | Pastille | Texte |
| --- | --- | --- |
| À jour | `e-pill--live` | Synchronisé |
| En cours | `e-pill--sync` | Synchronisation… |
| Hors ligne | `e-pill--offline` | Hors ligne · 3 en attente |

Export de l'historique (« Exporter mon historique (CSV) », fichier `historique-calculatrice.csv`) : cinq colonnes « Date ; Calcul ; Résultat ; Note ; Épinglé », séparées par des points-virgules, avec la marque UTF-8 en tête. Date au format `2026-12-09 14:32` (heure du navigateur), calcul tel qu'à l'écran, résultat au format de « Copier » (`1250,75`), « oui » ou « non » pour Épinglé. Toute cellule de texte (Calcul, Note) qui commence par `=`, `+`, `-` ou `@` reçoit une apostrophe devant, pour qu'un tableur ne l'exécute pas ; le Résultat reste un nombre. Pas de colonne d'auteur : l'initiale seule n'a pas de sens hors de l'application. Les calculs visibles, du plus récent au plus ancien (#300).

Pastille de synchronisation : seulement dans l'historique, jamais dans le menu de l'avatar, et sans nombre d'appareils (le service ne compte que des sessions ouvertes) (#315). Pendant le premier chargement elle prend la place de « Tout effacer » ; une fois l'historique chargé, elle passe sur sa propre ligne, sous le titre et au-dessus de la recherche (#316). Pendant la vérification de la session, l'en-tête garde ses outils et seul l'avatar devient un squelette rond de `hit-min`, après `dur-skeleton-delay` (#326).

Échecs : « Impossible de charger l'historique. Réessayer » quand rien n'est encore affiché ; « Synchronisation impossible. Réessayer » quand l'historique est déjà là, dans le même bandeau `e-banner--lost` ; une coupure du réseau garde la pastille « Hors ligne » (#322). Un navigateur qui refuse le stockage local ne peut pas garder de connexion : le pied de l'historique y affiche « Synchronisation impossible dans ce navigateur. Les calculs restent sur cet appareil. », sans lien « Se connecter », et l'en-tête n'offre pas « Se connecter » (#323).

Import : proposé une fois par navigateur ; Échap ferme sans choisir et la question revient à la visite suivante (#317). Textes au singulier, sans note, déjà importés et sans prénom selon #319. Quand l'envoi attend le réseau ou le service : « 12 calculs ajoutés à votre compte. Ils rejoindront vos autres appareils dès que possible. », puis la pastille « Hors ligne · 12 en attente » (#318). Pas de particules dans la fenêtre d'import (#320).

Prénom : 30 caractères au plus partout, dans Mon compte comme dans une session ; Join propose le prénom du compte, coupé à 30 caractères pour un compte plus ancien (#310). Une personne connectée ne voit pas « Me connecter d'abord » sur Join : l'avatar de l'en-tête suffit (#309).

Mon compte : ni pastille de synchronisation ni chiffres (calculs, notes, appareils) (#328). « Exporter mon historique (CSV) » est un lien `e-btn` qui télécharge le fichier du service ; à l'appui, toast « Téléchargement lancé » (#327, #363). « Synchroniser aussi les réglages » vaut pour tout le compte, désactivé pour un nouveau compte ; son nom accessible est son libellé visible et sa description « Effets identiques sur tous vos appareils. » ; un échec le remet en place avec le toast « Réglage non enregistré » (#330, #331, #333). Les réglages d'un autre appareil s'appliquent au prochain chargement de la page (#332). Après une connexion arrivée sur Mon compte, l'import est proposé au retour sur la calculatrice (#342).

## États de chargement et de connexion

| Situation | Composant | Texte |
| --- | --- | --- |
| Chargement de plus de `dur-skeleton-delay` | `e-skel` à la forme exacte du contenu attendu | aucun |
| Connexion à une session | `e-spinner` dans un anneau qui pulse | Connexion à la session d'Adam… |
| Connexion lente (plus de `dur-slow-network`) | `e-banner` neutre, icône de signal | Connexion lente. Vos calculs restent instantanés, la synchronisation peut prendre du retard. |
| Connexion perdue, seul | `e-banner--lost` avec compte à rebours et « Réessayer » | Connexion perdue. Vos calculs restent sur cet appareil. Nouvelle tentative dans 5 s. |
| Connexion perdue, en session | idem | Connexion perdue. Vos calculs continuent sur cet appareil. Nouvelle tentative dans 5 s. |
| Reconnexion impossible après 60 s | page ErrorSession, variante Session terminée | Vous avez été déconnecté de la session. |
| Fermée après 30 min sans activité | page ErrorSession | Cette session s'est fermée après 30 minutes sans activité. |
| Retiré par l'hôte | page ErrorSession | Adam vous a retiré de la session. |
| Recherche sans résultat | texte dans la liste | Aucun calcul ne correspond à « 1250 » |
| Historique du compte illisible | `e-banner--lost` dans le panneau | Impossible de charger l'historique. Réessayer |
| Historique qui ne se charge pas (hors ligne, ou après une mise en ligne) | `e-toast--error` avec action | Historique indisponible · Recharger |
| Connexion refusée ou annulée chez Google ou GitHub | `e-banner--lost` dans Se connecter | La connexion avec GitHub n'a pas abouti. Réessayez ou choisissez un autre compte. |
| Lien de calcul partagé illisible | toast d'erreur, calculatrice vide | Ce lien de calcul est incomplet |
| Partage système absent | bouton masqué | aucun |
| Fenêtre Partager qui ne se charge pas | `e-toast--error` avec action | Partage indisponible · Recharger |
| Panneau Réglages qui ne se charge pas (il se ferme) | `e-toast--error` avec action | Réglages indisponibles · Recharger |
| Image que le navigateur ne dessine pas | `e-toast--error` | Image impossible à enregistrer |
| Menu de partage du système qui échoue (refus du navigateur, données refusées) | `e-toast--error` | Partage impossible |
| Menu de partage du système fermé sans partager | rien | aucun |
| Hors ligne | `e-pill--offline` dans la barre du haut | Hors ligne |
| Retour de la connexion | toast avec `neon-lime` | Reconnecté |
| Un participant part | toast neutre | Sarah a quitté la session |
| L'hôte retire un participant | toast neutre | Vous avez retiré Sarah de la session (#280) |

La calculatrice elle-même n'a jamais de squelette : elle s'affiche immédiatement. Seuls l'historique du compte et la liste des participants en ont un. Un calcul partagé n'en a pas : tout est dans son lien.

## Partager un calcul

La fenêtre « Partager ce calcul » est une modale de `modal-width-wide`. En haut, une carte de `share-card-height`, aperçu fixe de l'image téléchargée : sans étincelles ni gerbe, puisque l'image ne peut pas les porter. Dans la carte, le signe du logo en `logo-mark-sm`, sans étincelles, et le nom de l'app en `fs-label` avec `ls-logo` en haut à gauche, l'adresse en `mono-sm` en bas à gauche, et en bas à droite l'expression, le résultat en `result-xl` avec un halo ambre, puis la note.

L'image fait 1 200 × 630 : la même carte à l'échelle de sa largeur (1 200 / 512), chaque élément ancré à son coin comme dans la fenêtre ; la hauteur en plus agrandit le vide du milieu.

Sous la carte : « Inclure la note » (si le calcul en a une), le champ du lien et « Copier le lien » sur une ligne tant que le champ garde `share-link-min`, la puce passant dessous sinon ; puis « Copier en texte », « Télécharger l'image » et « Partager… ». Chaque action confirme par un toast (« Lien copié », « Copié », « Image enregistrée »), sauf « Partager… », dont le menu du système est la réponse. La dernière ligne dit ce que porte le lien : « Le lien contient le calcul et la note, rien d'autre. Aucun compte n'est nécessaire pour l'ouvrir. », « Le lien contient le calcul, rien d'autre. Aucun compte n'est nécessaire pour l'ouvrir. » sans note, et rien quand la fenêtre ne propose pas de lien.

## Erreurs

Une page d'erreur garde la calculatrice dans le décor, garde le ton calme et donne toujours une sortie. Le titre dit ce qui s'est passé, la phrase dessous dit quoi faire, le bouton principal ramène à une calculatrice utilisable.

| Cas | Titre | Action |
| --- | --- | --- |
| Page introuvable | Cette page n'existe pas | Ouvrir la calculatrice |
| Invitation expirée ou session terminée | Cette session est terminée | Ouvrir la calculatrice |
| Session complète | La session est complète | Réessayer, ou calculer seul en attendant |
| Lien de connexion expiré | Ce lien de connexion a expiré | Recevoir un nouveau lien |
| Serveur indisponible (statut 503, quand l'API ou la base ne répondent pas sur une navigation) | Le service est momentanément indisponible | Continuer hors ligne |

## Logo

Le signe = de l'icône de l'app : une tuile sombre aux coins arrondis, deux barres ambre, une étincelle cyan puis une magenta au coin en haut à droite. Suivi du nom « Calculatrice » en Chakra Petch 600, il forme le logo. Les fichiers et leurs règles sont dans `../logo/`.

Dans l'interface, le signe est un SVG en ligne de viewBox 64, décoratif (`aria-hidden`), devant le nom qui reste du texte :

```html
<svg class="e-logo-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <rect x="1" y="1" width="62" height="62" rx="15" fill="#05060d" stroke="#262b4d" stroke-width="1" vector-effect="non-scaling-stroke"/>
  <rect x="15" y="22" width="34" height="7" rx="3.5" fill="#ffc83d"/>
  <rect x="15" y="35" width="34" height="7" rx="3.5" fill="#ffc83d"/>
  <circle cx="49" cy="17.5" r="2.4" fill="#2ef2ff"/>
  <circle cx="54.5" cy="12" r="1.5" fill="#ff5ad4"/>
</svg>
```

Les couleurs sont celles de `bg-000`, `line`, `neon-amber`, `neon-cyan` et `neon-magenta`, écrites dans le dessin parce qu'un SVG en ligne ne lit pas les variables de façon sûre partout ; le signe ne change pas avec le thème. Pas de halo sous 32px, pas d'étincelles sous 24px : l'en-tête garde les étincelles (`logo-mark` et `logo-mark-compact`), la carte de partage (`logo-mark-sm`) et le favicon n'en ont pas. En contraste forcé, le signe garde ses couleurs : il est décoratif et le nom reste lisible à côté.

## Iconographie

Icônes Lucide, contour `icon-stroke`, 20px dans un bouton de 44px, couleur `ink-muted` au repos et `ink` au survol. Jeu utilisé : `history` (historique), `share-2` (partager), `copy` (copier), `sticky-note` (note), `pin` (épingler), `corner-down-left` (réutiliser), `trash-2` (supprimer), `settings-2` (réglages), `user-plus` (inviter), `users` (participants), `log-in` (connexion), `mail` (lien par e-mail), `wifi-off` (connexion perdue), `signal-low` (connexion lente), `refresh-cw` (réessayer), `circle-alert` (échec dans un toast), `keyboard` (raccourcis), `x` (fermer), `search` (rechercher), et les logos officiels de GitHub et Google, dans leurs couleurs d'origine, jamais redessinés ni recolorés en néon. Pas d'émoji dans l'interface.

## Accessibilité

Chaque touche est un vrai bouton dont le nom commence par son libellé (règle WCAG 2.5.3) : « AC, tout effacer », « C, effacer la saisie », « Changer de signe » pour `±`, « Multiplier ». Seul le résultat porte `role="status"` ; l'expression et la puce ne sont pas annoncées. Le focus clavier est toujours visible avec `glow-cyan`. Le canvas des particules est `aria-hidden` et ne reçoit aucun événement. Modales et feuilles suivent le modèle WAI-ARIA dialog (focus piégé, Échap ferme, focus rendu au déclencheur) ; le menu du compte suit le modèle menu (flèches, Échap). Les raccourcis clavier sont ignorés quand le focus est dans un champ ; Ctrl C ou ⌘C copient le résultat seulement si aucun texte n'est sélectionné. Tous les textes respectent 4,5:1 sur leur fond (les placeholders prennent `ink-muted`), les bords de contrôles 3:1 ; le texte d'un élément inactif ne perd jamais de contraste. Le site reste utilisable à 200 % de zoom.

## Navigation et actions sensibles

* Le lien « Code source sur GitHub » apparaît en bas de chaque page pleine (calculatrice, pages d'erreur, connexion à une session, politique de confidentialité), jamais dans une modale ou une feuille.
* Toute action qui détruit quelque chose se confirme ou s'annule : « Tout effacer » propose « Annuler » pendant 5 s, terminer une session et supprimer un compte demandent une seconde étape.
* Après la connexion, on revient à l'écran d'où l'on est parti (la calculatrice, ou la page Rejoindre si l'on rejoignait une session) ; la page Mon compte s'ouvre depuis l'avatar en haut à droite, ou depuis l'avatar de la feuille d'historique sur mobile.
* Réglages et Raccourcis clavier ouvrent le même panneau ; Raccourcis le fait défiler jusqu'à la liste des raccourcis. Sa fermeture revient à l'écran d'origine.

## Ce qu'on ne fait jamais

* Écrire une couleur, une taille ou une durée en dur dans un composant.
* Ajouter une nouvelle couleur néon pour un nouvel élément : on réutilise la famille qui porte le même sens.
* Mettre deux aplats ambre pleins sur le même écran.
* Utiliser un dégradé violet bleu, un fond flouté façon verre ou une carte avec un liseré coloré à gauche.
* Mélanger les rayons : une touche est toujours `radius-key`.
* Lancer un effet qui masque le résultat pendant plus de `dur-sweep`.
* Afficher un curseur distant sans le prénom de la personne.
* Bloquer un calcul parce que le réseau est lent ou coupé.
* Afficher un spinner seul là où un squelette peut montrer la forme du contenu.

## Pour l'agent qui intègre

Charger les jetons comme variables CSS (`var(--neon-cyan)`, `var(--space-3)`, `var(--glow-amber)`), reprendre les classes de `components.css`, chaque fonction dans son dossier avec les seules classes qu'elle utilise et suivre la fiche de chaque composant. Le script des effets lit ses durées, quantités et couleurs dans les mêmes variables CSS, au démarrage. Un composant présent dans une maquette sans fiche ici se signale au designer avant d'être inventé.
