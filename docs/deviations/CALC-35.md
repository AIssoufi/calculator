# Écarts de CALC-35

Ticket : #35

## CALC-35-E1 · Ticket déjà réglé par la refonte néon

- Date : 2026-12-08 01:48
- Bloquant : non
- Constat : CALC-35 (21 octobre) visait la photo `bg.jpg` que posait `src/index.css`, étirée environ 2 fois par une fenêtre de 1280 px et livrée en deux copies. Depuis la refonte néon (commit `ad04a29`, 6 décembre), la décision E1 de `docs/design/refonte-neon/ECARTS.md` (ligne 17) donne au fond de l'app la couleur `bg-000` sous la poussière ambiante, sans photo, et `src/index.css` n'existe plus. Mesures sur le build de `master` (`81f8e44`) : la page ne demande aucune image ; le build garde une seule copie de `bg.jpg` (`build/images/bg.jpg`, 21 935 o), qui ne sert plus qu'à `public/404.html` ; à 1280 et 1920 px sur un écran 2x, le canevas des particules a deux pixels par pixel CSS. Le build du commit `351f523`, le dernier avec la photo, en livrait deux copies (`build/assets/bg-DuZ8nA3x.jpg` et `build/images/bg.jpg`). La solution proposée, un WebP de 1920 px, n'a plus d'objet, et l'historique du dépôt n'a aucune version de la photo plus grande que 720 × 405.
- Choix provisoire : aucun changement du fond. La pull request ajoute `e2e/background.spec.ts`, qui vérifie les critères du ticket à 1280 et 1920 px sur un écran 2x (fond `bg-000` sans image, aucune image chargée, particules dessinées à la densité de l'écran), et ferme CALC-35. La dernière copie de `bg.jpg`, celle de la page 404, part avec #113 (T8), comme le prévoient E1 et E16 du même fichier ; d'ici là, la 404 garde sa photo floue.
- Question : d'accord pour fermer CALC-35 ainsi, la page 404 gardant sa photo jusqu'à #113 ?
- Réponse : d'accord pour fermer CALC-35 ; la photo de la 404 part avec #113.
- Suivi : Aucun : CALC-35 est fermé.

## CALC-35-E2 · Captures avant/après hors de la pull request

- Date : 2026-12-08 01:48
- Bloquant : non
- Constat : le ticket demande « Before and after screenshots at a phone and a desktop width in the pull request ». GitHub ne permet pas de joindre une image à une pull request par son API : il faudrait committer les images dans le dépôt, où elles resteraient dans l'historique, ou les déposer à la main dans l'interface web.
- Choix provisoire : les captures (390 × 844 en 3x, 1920 × 1080 en 2x, et un recadrage du coin haut gauche au pixel de l'écran), prises sur le build du commit `351f523` (avant) et de `master` (après), sont sur une page claude.ai privée, liée depuis la pull request : https://claude.ai/artifact/DjxYixwUkQdcQ4BF7k2RZS. Seul le propriétaire peut l'ouvrir tant qu'il ne la partage pas.
- Question : cette page suffit-elle, ou faut-il déposer les captures dans la pull request à la main ?
- Réponse : la page privée suffit.
- Suivi : Aucun.
