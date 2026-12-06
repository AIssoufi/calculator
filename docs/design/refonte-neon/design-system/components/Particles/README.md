# Particles

Le moteur de particules et ses huit recettes : Gerbe, Étincelle, Anneau, Ligne effacée, Dissolution, Éclats, Onde, Envol.

Deux canvas plein écran, `aria-hidden`, `pointer-events: none`, fusion additive : `z-ambient` pour la poussière sous la calculatrice, `z-fx` pour les gerbes au-dessus. Le moteur lit au démarrage, dans les variables CSS des jetons, ses couleurs (`neon-*`, `ink`), ses durées (`life-*`, `dur-wave`, `dur-sweep`) et ses quantités (`particle-*`) : rien n'est écrit en dur dans le script. L'aperçu ci-dessous contient le moteur de référence (environ 170 lignes, sans dépendance), aussi livré seul dans `effets/sparks.js` : à porter dans `effects.ts`.

## Intensité

`setIntensity(1)` pour Plein, `setIntensity(0.4)` pour Doux, `setIntensity(0)` pour Désactivés : à 0, la poussière disparaît et la boucle d'animation s'arrête. Sans réglage choisi, le moteur suit `prefers-reduced-motion`, y compris quand il change en cours de visite. La poussière tourne en continu en Plein et Doux ; tout le reste s'arrête quand il n'y a plus rien à dessiner, et la boucle s'arrête quand l'onglet est caché.

## Cycle de vie

`destroy()` arrête la boucle et retire tous les écouteurs (visibilité, redimensionnement, réglage système). À appeler au démontage du composant React.

## Résultat lisible

Pendant le balayage du = et la vie de ses particules, le canvas des gerbes découpe la zone du résultat : aucune particule ne passe devant le nombre qui s'affiche.
