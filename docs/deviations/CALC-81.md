# Écarts de CALC-81

Ticket : #81

## CALC-81-E1 · Cadence du Live check dans le README

- Date : 2026-12-08 01:00
- Bloquant : non
- Constat : le premier critère du ticket #81 demande que le README donne la cadence réelle du Live check. Le README racine reprend mot pour mot le README cible du redesign, dont la ligne 135 ([docs/design/refonte-neon/readme/README.md](https://github.com/AIssoufi/calculator/blob/master/docs/design/refonte-neon/readme/README.md?plain=1#L135)), dans le tableau « Quality on every pull request », dit « Live check | The production site, its headers and its Content-Security-Policy, after each deployment ». Le workflow ne tourne pourtant ni après chaque déploiement ni sur les pull requests : il suit un cron horaire que GitHub retarde et saute, soit 131 exécutions du 27 octobre au 7 décembre 2026, 3 ou 4 par jour, environ 7 h d'écart (de 3,6 h à 26 h).
- Choix provisoire : le README racine dit « a few times a day » à la place de « after each deployment », dans le même tableau ; le README cible n'est pas modifié. Réversible en une ligne.
- Question : faut-il reporter « a few times a day » dans le README cible, ou plutôt faire tourner aussi le Live check après chaque déploiement de production (un ticket de suite, déclenché par la check run « Cloudflare Pages » de master), pour que « after each deployment » devienne vrai ?
- Réponse : « a few times a day » est reporté dans le README cible. Pas de ticket pour lancer le Live check après chaque déploiement : le moniteur de E2 couvre le besoin.
- Suivi : Aucun dans l'app : le designer a corrigé le README cible, apporté sur `master` par CALC-180 ([#180](https://github.com/AIssoufi/calculator/issues/180)) ; le README racine le disait déjà. Pas de ticket.

## CALC-81-E2 · Moniteur externe toutes les 15 minutes, service à choisir

- Date : 2026-12-08 01:01
- Bloquant : non
- Constat : le deuxième critère du ticket #81 demande « An external monitor checks the live site at least every 15 minutes and alerts on failure (needs the owner's choice of service) », et le ticket réserve au propriétaire le choix du service et le compte ou le secret qu'il demande. Avec 3 ou 4 passages du Live check par jour, une panne peut passer inaperçue pendant des heures. Deux options : (a) un Cloudflare Worker à part, avec un Cron Trigger toutes les 5 minutes, dans le compte Cloudflare qui héberge déjà le site, qui reprend les vérifications de `scripts/live-check/check-live-site.sh` (`/`, `/manifest.json` et les fichiers hachés de la page) ; il demande un token Cloudflare pour le déployer et un canal d'alerte (une issue GitHub ouverte avec un token, ou un e-mail par Email Routing), et il tombe en même temps que Cloudflare. (b) un service de surveillance gratuit (UptimeRobot, Better Stack) qui interroge `/` et `/manifest.json` toutes les 5 minutes et alerte par e-mail ou par application : aucun code et indépendant de Cloudflare, mais il ne vérifie que des URL fixes, pas les fichiers hachés qui changent à chaque déploiement, et il demande un compte au nom du propriétaire.
- Choix provisoire : aucun moniteur ; cette pull request ne livre que la cadence réelle dans le README, la doc et le workflow, et l'issue #81 reste ouverte pour ce critère. Recommandation : (a), que propose le ticket, parce qu'il vérifie aussi les fichiers hachés ; (b) si vous préférez ne rien héberger.
- Question : quel service choisissez-vous, et pouvez-vous fournir l'accès qu'il demande (un token Cloudflare et le canal d'alerte pour (a), un compte pour (b)) ?
- Réponse :
- Suivi :
