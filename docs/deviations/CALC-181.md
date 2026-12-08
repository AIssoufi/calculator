# Écarts de CALC-181

Ticket : #181

## CALC-181-E1 · Marge du bas du corps sous le bord de 870 à 893px de haut, la carte au-dessus du corps

- Date : 2026-12-08 07:25
- Bloquant : non
- Constat : la question Q74 de [`ECARTS.md`](../design/refonte-neon/ECARTS.md) (journal J140) disait que de 870 à 961px de haut, sur une tablette ou un desktop, « seul le pied de page passe sous le bord » quand la carte d'un calcul partagé est au-dessus du corps. Mesuré dans Chromium avec le jeton `bp-shared-card` (870px) : les touches finissent à 870px du haut, pile au bord de la fenêtre, et le corps à 894px. De 870 à 893px de haut, la marge intérieure du bas du corps (`space-6`, 24px) passe donc aussi sous le bord, avec le pied de page ; la page défile de 92px à 1280 × 870, et de 62px à 1440 × 900. Les touches restent entières, comme le dit le jeton dans `tokens.json` (« les touches entières »).
- Choix provisoire : la carte se pose au-dessus du corps dès `bp-shared-card` (870px), comme la réponse à Q74 et la fiche SharedCard le disent ; le test de bout en bout vérifie que les touches restent entières dans la fenêtre, et non plus le corps entier.
- Question : garder 870px, la marge du bas du corps passant sous le bord jusqu'à 893px, ou monter le seuil à 894px pour que le corps reste entier ?
- Réponse :
- Suivi :
