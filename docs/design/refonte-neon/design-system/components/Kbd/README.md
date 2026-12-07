# Kbd

Une touche du clavier physique, dans la liste des raccourcis et les aides.

`<kbd class="e-kbd">` en `mono-sm`, fond `bg-300`, rayon `radius-xs`. Une combinaison s'écrit avec deux `e-kbd` séparés d'un « + » en texte (`Ctrl` + `C`). Sur Mac, Ctrl devient la touche Commande, dessinée avec l'icône `command`. Retour arrière se dessine avec l'icône `delete`. Une `kbd` ne peut pas porter d'`aria-label` : l'icône est cachée aux lecteurs d'écran (`aria-hidden`), et le nom de la touche suit dans la `kbd` en texte caché à l'écran, « Retour arrière », ou « Commande » pour ⌘. Les caractères ⌘ et ⌫ ne s'écrivent jamais en texte : aucune des polices ne les a.
