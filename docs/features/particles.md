# Particles

Each key press plays the particles of the design system (« Particules et mouvement » of its README), from [`src/features/effects/`](../../src/features/effects/):

- `engine/` ports `sparks.js` of the design system, with no dependency. The colors, lives, counts, durations and sizes come from `tokens.css`, read once at start.
- The engine loads on demand (`import()`), in a chunk of its own of about 4.4 kB gzipped, once the page has rendered: the calculator shows and computes first, and the dust starts a moment later. Until the engine loads, and if it never does, offline after a deployment, keys play no effect.
- `Effects` draws two canvases over the whole viewport, hidden from assistive technologies, from clicks and in forced colors: the dust under the calculator, and the bursts above it.
- A listener of the Redux listener middleware compares the states before and after each key press, and plays its effects from the key pressed. A key typed on the keyboard plays from its button.
- `=` clears the line between the screen and the keys: under the screen, or down the joint between them in landscape, where its particles leave toward the keys. Meanwhile, the bursts never draw over the result.
- A shared calculation that opens plays the effects of a `=` that computes, the line cleared and the amber wave from `=`, as if it had just been computed: once the engine has loaded, and only while the screen still shows it.
- The Envol flies in an arc between the screen and the history, when its row shows: in amber to the new row, once the line of `=` has cleared, and in cyan from a row back to the result after « Réutiliser ».
- The effects play at the intensity chosen in the Settings panel: Plein, Doux or Désactivés. Before any choice, they follow `prefers-reduced-motion`, live: when the system asks for less motion, nothing is drawn, the loop stops and the screen does not shake.
- The dust draws 30 frames a second on a phone layout, narrower than `bp-compact` or lower than `bp-short`, and on a device too slow to hold 60.
