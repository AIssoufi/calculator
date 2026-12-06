# Ghost

Le chiffre fantôme : le nombre affiché, répété en contour géant derrière la calculatrice, comme une trace au néon sur le fond.

`<div class="e-ghost" aria-hidden="true">150</div>`, premier enfant de la page, sous la calculatrice (`z-ambient`). Chakra Petch en `ghost-size`, remplissage transparent, contour `ghost-stroke` en `ghost-ink`. Il dépasse de `space-6` à droite et de `ghost-sink` en bas : on n'en voit jamais tout le dessin.

Il affiche la même chaîne que le résultat (format français compris) et change avec lui, sans animation. Il reste vide quand l'écran affiche 0 et quand la chaîne dépasse 5 caractères : au-delà, le contour géant ne se lit plus. Absent sous `bp-compact`, en paysage (hauteur sous `bp-short`) et en contraste forcé. Il ne reçoit aucun clic.
