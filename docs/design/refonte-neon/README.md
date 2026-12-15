# Refonte néon de la calculatrice

Dossier de passation de la refonte de calculator.issoufi.fr. Tout ce qu'il faut pour l'intégrer est ici. Le prompt du rapport d'écarts est dans [`PROMPT-AGENT.md`](PROMPT-AGENT.md), celui de l'implémentation dans [`PROMPT-IMPLEMENTATION.md`](PROMPT-IMPLEMENTATION.md).

## Sources de vérité

| Quoi | Où | Rôle |
| --- | --- | --- |
| Design system | [`design-system/README.md`](design-system/README.md), [`tokens.json`](design-system/tokens.json), [`tokens.css`](design-system/tokens.css), [`components.css`](design-system/components.css) | Couleurs, typographie, espacements, rayons, lueurs, durées, nombre de particules, composants, textes, règles. **Prime sur tout le reste.** |
| Fiches des composants | [`design-system/components/<Composant>/`](design-system/components) | Règles d'usage (`README.md`) et aperçu HTML (`preview.html`) de chaque composant |
| Captures | [`ecrans/`](ecrans) | Rendu attendu de chaque écran, à comparer pendant les tests visuels |
| Maquettes source | [`maquettes-source/`](maquettes-source) | Le balisage et la logique exacts de chaque écran (fichiers `.dc.html` de l'outil de design). Ils ne s'ouvrent pas tels quels dans un navigateur : lisez-les comme une spécification. Les adresses `/_blob/…` dans leur `<head>` désignent `design-system/tokens.css`, `design-system/components.css` et `effets/sparks.js` (et, pour l'écran Icons, les fichiers de `icones/`) ; celle du `<helmet>` désigne les polices des maquettes, les mêmes familles et graisses que le site, en sous-ensemble latin. |
| Navigation | [`navigation.md`](navigation.md) | Chaque lien et bouton qui mène à un autre écran |
| Réponses au rapport d'écarts | [`REPONSES.md`](REPONSES.md) | Les décisions prises sur chaque entrée d'`ECARTS.md`. **Prime sur le design system quand les deux divergent.** |
| Icônes de l'app | [`icones/`](icones) | Favicon (SVG et ICO), icônes 192 et 512, icône plein cadre pour le manifeste, icône Apple |
| Logo | [`logo/`](logo) | Logo principal, version fond clair, version une couleur et signe seul, en SVG avec le nom vectorisé, et leurs règles (`logo/README.md`) |
| Moteur de particules | [`effets/sparks.js`](effets/sparks.js) | Moteur de référence sans dépendance, à porter en TypeScript |

Les versions en ligne, pour le propriétaire : [maquettes](https://claude.ai/artifact/CAfEMPCNnsMfagqZfygNsa) et [design system](https://claude.ai/artifact/6TpoMtmxwUVKPa2psCkiTQ). Les fichiers de ce dossier en sont la copie exacte au moment de la passation.

## Écrans

### Refonte

| Écran | Capture | Ce qu'il montre |
| --- | --- | --- |
| `Main` | [Main.png](ecrans/Main.png) | Calculatrice desktop sans compte, jouable dans la maquette : clavier en quatre familles (chiffres cyan, fonctions, opérateurs magenta, = ambre), ligne d'expression au-dessus du résultat, puce « Ajouter une note » après un =, panneau d'historique (recherche, épinglés, notes, actions par ligne), « Tout effacer » avec Annuler pendant 5 s, gros chiffre fantôme en fond, lien GitHub seul en pied de page. |
| `Effects` | [Effects.png](ecrans/Effects.png) | Les huit effets de particules et ce qui les déclenche. |
| `HistRow` | [HistRow.png](ecrans/HistRow.png) | La ligne d'historique sélectionnée : Réutiliser, Copier, Note, Partager, Épingler, Supprimer. |
| `Mobile` | [Mobile.png](ecrans/Mobile.png) | Calculatrice mobile après un résultat. |
| `MobileHistory` | [MobileHistory.png](ecrans/MobileHistory.png) | Historique en feuille sur mobile, avec une ligne sélectionnée et une note en cours d'écriture. |
| `Shared` | [Shared.png](ecrans/Shared.png) | Ouverture d'un lien de calcul partagé. |
| `Share` | [Share.png](ecrans/Share.png) | Partager un calcul : carte image, lien, texte, menu de partage du système. |
| `Settings` | [Settings.png](ecrans/Settings.png) | Réglages (Effets) et raccourcis clavier. Son et vibration viendront plus tard. |
| `Tablet` | [Tablet.png](ecrans/Tablet.png) | Tablette, de 600 à 960px : corps desktop centré, historique en feuille. |
| `Landscape` | [Landscape.png](ecrans/Landscape.png) | Téléphone en paysage, hauteur sous 500px : écran à gauche, clavier à droite. |
| `Icons` | [Icons.png](ecrans/Icons.png) | Icônes de l'app à leurs tailles d'usage. |

### Calculer à plusieurs

| Écran | Capture | Ce qu'il montre |
| --- | --- | --- |
| `Collab` | [Collab.png](ecrans/Collab.png) | Session desktop : une participante de démonstration tape, son curseur porte son prénom, ses touches et particules sont violettes, l'historique porte l'initiale de l'auteur de chaque calcul. |
| `Invite` | [Invite.png](ecrans/Invite.png) | Lien d'invitation, droits des invités, participants, fin de session avec confirmation. |
| `Join` | [Join.png](ecrans/Join.png) | Rejoindre depuis le lien sur mobile, avec un prénom, sans compte. |
| `CollabMobile` | [CollabMobile.png](ecrans/CollabMobile.png) | Session sur mobile : la touche pressée par l'autre s'allume dans sa couleur, avec son initiale. |

### Compte

| Écran | Capture | Ce qu'il montre |
| --- | --- | --- |
| `SignIn` | [SignIn.png](ecrans/SignIn.png) | Version livrée : Google et GitHub, sans mot de passe ; variante « connexion refusée » dans la maquette source. |
| `SignInLater` | [SignInLater.png](ecrans/SignInLater.png) | Version plus tard : avec le lien par e-mail ; erreur d'adresse, envoi, « Vérifiez votre boîte mail ». |
| `Import` | [Import.png](ecrans/Import.png) | Première connexion : importer l'historique de l'appareil. |
| `Account` | [Account.png](ecrans/Account.png) | Mon compte : synchronisation, prénom affiché, export CSV, déconnexion, suppression avec saisie de confirmation. |
| `MainSignedIn` | [MainSignedIn.png](ecrans/MainSignedIn.png) | Calculatrice desktop connectée, menu du compte ouvert depuis l'avatar. |
| `Privacy` | [Privacy.png](ecrans/Privacy.png) | Politique de confidentialité, textes définitifs ; la date est celle de la mise en ligne des comptes. |

### États et erreurs

| Écran | Capture | Ce qu'il montre |
| --- | --- | --- |
| `Loading` | [Loading.png](ecrans/Loading.png) | Chargement : la calculatrice s'affiche tout de suite, l'historique du compte en squelette. |
| `ConnectionLost` | [ConnectionLost.png](ecrans/ConnectionLost.png) | Connexion perdue en session : le calcul continue sur l'appareil, compte à rebours, Réessayer ; au retour, l'écran reprend l'état de la session, rien n'est rejoué. |
| `NetworkStates` | [NetworkStates.png](ecrans/NetworkStates.png) | Tous les messages de connexion, de synchronisation et de session. |
| `Connecting` | [Connecting.png](ecrans/Connecting.png) | Connexion à une session, puis le cas lent. |
| `ErrorSession` | [ErrorSession.png](ecrans/ErrorSession.png) | Session terminée ; la même page sert pour session complète, fermée après 30 minutes, retiré par l'hôte, reconnexion impossible, session introuvable et lien de connexion expiré (textes dans la maquette source). |
| `ErrorServer` | [ErrorServer.png](ecrans/ErrorServer.png) | Service indisponible, calcul hors ligne. |
| `Error404` | [Error404.png](ecrans/Error404.png) | Page introuvable. |

## Décisions déjà prises

* Thème sombre seulement, nommé Néon. Pas de thème clair dans cette version.
* Le moteur de calcul garde son comportement actuel (gauche à droite, = répété, %, C puis AC, 9 chiffres saisis au plus, arrondi à 12 chiffres). La refonte ajoute seulement le suivi de l'expression affichée au-dessus du résultat.
* Les nombres s'affichent au format français (espace fine insécable pour les milliers, virgule décimale, moins U+2212, exposant écrit `1,23456789013e+11`) ; la touche décimale affiche « , » et le clavier accepte « . » et « , ».
* Effets à Plein par défaut, Désactivés si `prefers-reduced-motion`. Pas de son ni de vibration dans cette version.
* Pied de page : uniquement le lien vers https://github.com/AIssoufi/calculator. Plus de LinkedIn, de copyright ni de logos des technos.
* Polices servies par le site en `woff2`, jamais depuis Google.
* Historique, notes et épinglés sans compte dans le stockage du navigateur ; avec compte, synchronisés.
* Partage d'un calcul par lien : le calcul et la note sont dans l'adresse, rien n'est stocké.
* Session à plusieurs : jusqu'à 4 personnes, une seule calculatrice partagée, appuis appliqués dans l'ordre d'arrivée au serveur, pas de compte pour rejoindre.
* Connexion sans mot de passe : avec Google ou GitHub, Facebook abandonné (#258) ; lien par e-mail valable 15 minutes, plus tard.

## Architecture

Décidée par Adam le 6 décembre 2026 et écrite dans `docs/decisions/` :

| Décision | Fichier |
| --- | --- |
| Le site, l'API et les sessions dans un seul Worker Cloudflare, à la place de Pages | `0015-host-the-app-and-its-server-on-one-cloudflare-worker.md` |
| Une session à plusieurs = un Durable Object qui applique les touches avec le même moteur que le navigateur | `0016-run-each-shared-session-in-a-durable-object.md` |
| Comptes avec Better Auth et D1 ; Google et GitHub, Facebook abandonné (#258), le lien par e-mail plus tard | `0017-accounts-with-better-auth-and-d1.md` |
| Historique synchronisé ligne par ligne, la dernière modification gagne | `0018-sync-the-history-entry-by-entry.md` |
| Un dossier par fonctionnalité, effets pilotés par Redux, polices servies par le site | `0019-organize-the-app-by-feature-and-self-host-the-fonts.md` |

Conséquences à retenir pour l'intégration :

* La Content-Security-Policy de `public/_headers` reste aussi stricte : polices servies par le site (pas de Google Fonts, contrairement à ce que pourrait laisser croire l'aperçu du design system en ligne), aucun avatar chargé chez Google, Facebook ou GitHub, image de partage téléchargée sans passer par une adresse `blob:`, formulaires envoyés avec `fetch`.
* La partie e-mail de la connexion est masquée tant qu'Adam n'a pas choisi comment envoyer les e-mails. Les écrans `SignInLater` (envoi du lien) et `ErrorSession` (lien expiré) restent la référence pour plus tard.
* Les décisions 0015 à 0018 ont été révisées après le rapport d'écarts : en-têtes de sécurité posés par le Worker, Worker Previews et base D1 séparée pour les aperçus, aucun appel réseau pour un visiteur jamais connecté, calcul local pendant une coupure en session, Better Auth réglé pour ne garder que le nom et l'e-mail.
* Le lien d'invitation porte un identifiant aléatoire d'au moins 128 bits (`/s/q7Hk2Lm9Xa4TbN8vRc3PwE`), jamais un code court qu'on pourrait deviner.
* Ordre : d'abord tout ce qui ne demande pas de serveur, puis le passage au Worker et les sessions à plusieurs, puis les comptes et la synchronisation.

## Le README du projet

`readme/README.md` est le README cible, à publier à la racine quand la refonte est livrée (aperçu du rendu GitHub : `readme/apercu.png`). Ses images sont pour l'instant tirées des maquettes ; elles vont dans `docs/readme/` et sont remplacées par des captures de l'application réelle. Les sections détaillées de l'actuel README ne disparaissent pas : elles déménagent mot pour mot dans `docs/engine.md` (How it computes, Keyboard and screen readers), `docs/development.md` (Tests, Commit messages, Dependency updates) et `docs/deployment.md` (Deployment, mis à jour pour le Worker).
