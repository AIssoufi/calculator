# Écarts de CALC-94

Ticket : #94

## CALC-94-E1 · engineStrict gardé alors que le run Dependabot avait échoué

- Date : 2026-12-08 01:00
- Bloquant : non
- Constat : le ticket #94 propose, si le premier run npm de Dependabot après #89 échoue sur la version de Node.js, de retirer `engineStrict` ou de ne vérifier la version que dans la CI. Ce run a bien échoué (2026-11-04, `ERR_PNPM_UNSUPPORTED_ENGINE`, Node.js 24.22.2), comme ceux des 11, 18 et 25 novembre. Mais depuis le 2026-11-30, Dependabot installe lui-même le Node.js de `.nvmrc` (dependabot-core#16913) : le run du 2026-12-02 a utilisé Node.js 26.14.0, sans erreur, et a ouvert les PR #103, #104 et #105.
- Choix provisoire : `engineStrict: true` reste dans `pnpm-workspace.yaml` ; la raison est écrite dans l'ADR `docs/decisions/0014-move-to-node-26.md` (section « Dependabot npm updates »). Revenir en arrière tiendrait en une ligne.
- Question : garder `engineStrict`, maintenant que Dependabot tourne sur le Node.js de `.nvmrc`, ou le retirer quand même pour ne plus dépendre de ce comportement de Dependabot ?
- Réponse : garder `engineStrict`.
- Suivi : Aucun : le choix provisoire reste.

## CALC-94-E2 · Les échecs de Dependabot passent inaperçus

- Date : 2026-12-08 01:00
- Bloquant : non
- Constat : hors ticket. Les runs npm de Dependabot ont échoué quatre semaines de suite (4, 11, 18 et 25 novembre) sans qu'aucune alerte ne le signale : un run qui échoue n'ouvre pas de PR et n'apparaît que dans l'onglet Actions. Les mises à jour npm, sécurité comprise, ont donc été suspendues un mois sans que personne ne le sache.
- Choix provisoire : rien n'est changé dans ce ticket.
- Question : ouvrir un ticket pour surveiller ces runs (par exemple une tâche planifiée qui lit le dernier run « Dependabot Updates » et ouvre une issue s'il a échoué), ou s'en tenir aux notifications de GitHub ?
- Réponse : oui, un ticket pour une tâche planifiée qui ouvre une issue quand le dernier run « Dependabot Updates » a échoué.
- Suivi : [#191](https://github.com/AIssoufi/calculator/issues/191)
