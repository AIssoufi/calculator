# Écarts de CALC-63

Ticket : #63

## CALC-63-E1 · Contenu de l'image de la carte et son texte alternatif

- Date : 2026-12-08 01:57
- Bloquant : non
- Constat : le ticket demande une image de 1200 × 630 « taken from a current screenshot » qui « matches the live look », et une balise `og:image:alt`, sans dire quel écran montrer ni quel texte écrire. Le titre (`og:title`) et la description (`og:description`) reprennent le `<title>` « Calculatrice » et la description de la page, comme le ticket le propose.
- Choix provisoire : `public/og-image.png` est une capture du site en production à 1200 × 630, après `1250 × 12 % =` (le calcul de la maquette Partager) : l'écran affiche 150, le panneau Historique garde la ligne, heure figée à 11:00, particules de fond visibles. Le texte alternatif est « La calculatrice néon affiche 1250 × 12 % = 150, et son historique garde le calcul. ». `scripts/og-image/capture-og-image.mjs` refait la même capture quand le look change.
- Question : garder cette capture et ce texte alternatif, ou préférer une autre image (par exemple une composition dédiée comme la bannière du README, avec le nom et une phrase d'accroche) et un autre texte ?
- Réponse : gardés, la capture et le texte alternatif, avec une espace dans le nombre, comme à l'écran : « La calculatrice néon affiche 1 250 × 12 % = 150, et son historique garde le calcul. »
- Suivi : [#192](https://github.com/AIssoufi/calculator/issues/192)

## CALC-63-E2 · Un lien de calcul partagé montre la carte générique du site

- Date : 2026-12-08 01:57
- Bloquant : non
- Constat : un lien « Partager ce calcul » (`/?c=1250x12%25&n=…`) est une page de l'app avec un calcul dans son adresse. Les balises de `index.html` sont fixes : `og:url` et le lien canonique nomment `https://calculator.issoufi.fr/`, et l'image est celle du site. Les robots des aperçus n'exécutent pas de JavaScript, donc l'app ne peut pas changer ces balises selon le calcul. Le dialogue Partager sait déjà dessiner une carte PNG de 1200 × 630 du calcul (`calcul-150.png`).
- Choix provisoire : un lien de calcul partagé affiche la même carte que le site : « Calculatrice », la description et la capture. Le lien canonique de ces pages renvoie vers la racine, ce qui les garde hors des résultats de recherche.
- Question : ouvrir un ticket pour que l'aperçu d'un lien partagé montre son calcul (titre « 1 250 × 12 % = 150 », image de la carte du calcul) ? Il demande du code côté serveur, qui trouverait sa place dans le Worker de T9 (#114).
- Réponse : oui, un ticket pour que l'aperçu d'un lien partagé montre son calcul, après T9 (#114), puisqu'il passe par le Worker. Priorité basse.
- Suivi : [#187](https://github.com/AIssoufi/calculator/issues/187), priorité basse.
