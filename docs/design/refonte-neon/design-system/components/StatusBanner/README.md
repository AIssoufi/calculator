# StatusBanner

Bannières et pastilles qui disent l'état de la connexion et de la synchronisation, sans jamais bloquer le calcul.

Bannière neutre pour une connexion lente, `e-banner--lost` pour une connexion perdue (avec compte à rebours et bouton Réessayer), `e-banner--ok` pour un retour. La bannière se place sous la barre du haut, pleine largeur sur mobile, et se ferme seule quand la situation revient à la normale. Pastilles `e-pill--live`, `--sync`, `--offline` pour l'état permanent (session en direct, synchronisation, hors ligne). Région `aria-live="polite"`, sauf la connexion perdue en `assertive`.
