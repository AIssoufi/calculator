# Écarts de CALC-34

Ticket : #34

## CALC-34-E1 · Touches moins hautes qu'en `key-size-mobile` sur un téléphone en paysage très bas

- Date : 2026-12-08 01:40
- Bloquant : non
- Constat : le ticket CALC-34 demande qu'à 667 × 375 (iPhone SE, iPhone 8) et 844 × 390 « every key, `=` included, is inside the viewport and the page does not scroll ». Le design system dit l'inverse : « Quand la hauteur manque (téléphone court en portrait, sous environ 610px, ou paysage sous 384px), la page défile : rien n'est coupé ni caché, les touches gardent `key-size-mobile` » (`docs/design/refonte-neon/design-system/README.md`, ligne 67), et « une touche mobile ne descend jamais sous `key-size-mobile` » (ligne 53). Le ticket a été écrit avant la refonte néon (il cite des fichiers qui n'existent plus), mais son problème existe toujours : les cinq rangées de touches (5 × 64px), leurs quatre gouttières `space-3` et les marges `space-2` de la page demandent 384px. Avant ce ticket, à 667 × 375, la page défilait de 9px et le bas de la rangée « 0 , = » sortait de la fenêtre ; à 740 × 360 et 800 × 360 (beaucoup de téléphones Android) et à 568 × 320, de 24 à 64px. À 844 × 390, tout tenait déjà.
- Choix provisoire : le ticket est suivi. En paysage seulement, sous 384px de haut, les touches perdent de la hauteur pour que les cinq rangées tiennent dans la fenêtre : 62px à 667 × 375, 59px à 360px de haut, 51px à 568 × 320, jamais moins que `hit-min` (44px, atteint à 284px de haut), en dessous de quoi la page défile comme avant. Leur largeur, la gouttière `space-3` et les marges de la page ne changent pas. La hauteur suit la fenêtre visible (`100dvh`), barres du navigateur déduites. À 384px de haut et au-delà (844 × 390, la capture Landscape), en portrait et sur desktop, rien ne change. Le README du design system n'est pas modifié, ce dossier n'appartenant qu'à #118.
- Question : garder des touches plus basses que `key-size-mobile` en paysage sous 384px de haut, jusqu'à `hit-min` (les lignes 53 et 67 du README du design system diraient alors « sauf en paysage, où les touches descendent jusqu'à `hit-min` pour tenir dans la fenêtre »), ou revenir à la règle du design system, la page défilant et le bas du clavier sortant de la fenêtre à 667 × 375 ?
- Réponse :
- Suivi :
