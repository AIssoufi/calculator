# Settings

« Réglages » and « Raccourcis clavier », in the header, open the Settings panel, from [`src/features/settings/`](../../src/features/settings/): a modal where the history is a panel beside the body, a sheet from the bottom elsewhere, which a drag downwards closes. « Raccourcis clavier » hides on phones, narrower than `bp-compact` or lower than `bp-short`, where a keyboard is unlikely; `?` opens the panel too.

- « Effets » chooses Plein, Doux or Désactivés. The choice plays a preview burst from its segment, on a canvas of the panel, since the browser draws a modal dialog above the canvases of the page, and the store keeps it in the local storage, under `calculator.effects`. Before any choice, Désactivés shows pressed when the system asks for less motion, Plein otherwise; a corrupt stored value counts as no choice.
- The list of the shortcuts writes each key in a `kbd`: Retour arrière with the icon `delete`, and ⌘ + C with the icon `command` on a Mac, each with its name in a hidden text. « Raccourcis clavier » and `?` open the panel scrolled to the list, its body alone scrolling, so that its title and « Fermer » stay in sight.
- « Fermer » takes the focus first. The panel closes with « Fermer », Escape or a press that starts and ends beside it, and gives the focus back to where it was: the button, or the page after `?`, so that the typing goes on.
- The panel loads on demand, in a chunk of its own of about 2.4 kB gzipped. A panel that fails to load closes, with the toast « Réglages indisponibles » and « Recharger ».
