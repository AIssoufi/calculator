# Toast

Confirmation brève, affichée `dur-toast`, placée là où elle ne couvre jamais une touche.

Icône `check` en `neon-lime` pour une réussite, `circle-alert` en `neon-red` pour un échec. Texte court qui tient sur une ligne même sur un téléphone de 320 px, soit une trentaine de caractères au plus (#363), sans point final (« Copié », « Lien copié », « Copie impossible », « Calcul supprimé · Annuler », « Historique indisponible · Recharger », « Partage indisponible · Recharger », « Réglages indisponibles · Recharger », « Image impossible à enregistrer », « Partage impossible », « Session indisponible · Recharger », « Touche non prise en compte », « Prénom enregistré », « Prénom non enregistré », « Déconnexion impossible », « Suppression impossible », « Compte indisponible · Recharger »). Un toast avec une action reste `dur-undo`. Un seul toast à la fois : le nouveau remplace l'ancien. Région `aria-live="polite"`.

Place du toast de la page :

| Fenêtre | Place |
| --- | --- |
| Desktop et tablette d'au moins `bp-tall` de haut | En bas, au milieu, à `space-8` du bord, sous le corps. |
| Desktop resserré, plus bas que `bp-tall` | En haut, au milieu de l'en-tête. |
| Téléphone en portrait, sous `bp-compact` | En haut, au milieu de l'en-tête, par-dessus le logo et les boutons. |
| Téléphone en paysage, sous `bp-short` de haut | En haut de la colonne de l'écran, au milieu de l'en-tête, comme en portrait. |

Le toast ne dépasse jamais la fenêtre : au plus sa largeur moins deux `space-4`. Plus étroit que son contenu, il passe à la ligne entre son texte et son action.

Pendant qu'une feuille est ouverte, le toast s'affiche dans la feuille, au-dessus de son contenu, et il se ferme avec elle : l'action faite reste faite.

« Historique indisponible · Recharger », « Partage indisponible · Recharger » et « Réglages indisponibles · Recharger » s'affichent quand l'historique, la fenêtre Partager ou le panneau Réglages ne se chargent pas (le panneau se ferme alors) (hors ligne, ou après une mise en ligne) ; « Recharger » recharge la page. Aucun toast quand la personne ferme le menu de partage du système sans partager, ni quand ce menu s'ouvre : le menu est lui-même la réponse.

Sessions et compte : « Session indisponible · Recharger » quand le code des sessions ne charge pas (#249) ; « Touche non prise en compte » pour une touche refusée sous mouvement réduit ou effets coupés (#254) ; « Prénom enregistré » (icône `check`), « Prénom non enregistré », « Déconnexion impossible », « Suppression impossible » et « Compte indisponible · Recharger » pour Mon compte (#259). Une connexion que le service ne peut pas lancer affiche le bandeau du refus, pas un toast (#259).

Si un texte dépasse malgré tout la largeur permise, il passe sur deux lignes équilibrées (`text-wrap: balance`) à côté de son icône plutôt que d'être coupé par le bord de l'écran ; c'est un filet de sécurité, pas une mise en page à viser (#363).
