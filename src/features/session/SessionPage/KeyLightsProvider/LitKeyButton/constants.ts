import type { KeyLight } from '../../../client/types';

/** Class of each light of a key. */
export const LIGHT_CLASSES: Readonly<Record<KeyLight['type'], string>> = Object.freeze({
  /** A key that another participant pressed (`Presence` guideline). */
  peer: 'is-peer',
  /**
   * A refused key while the effects are off or the system asks for less motion: the red glow
   * replaces the shake, as for an error (design system README, « Réglage Effets »).
   */
  refused: 'is-refused'
});

/** CSS variable that gives a key pressed by another participant their color. */
export const PEER_COLOR_PROPERTY = '--peer';

/**
 * Class of the initial of another participant on the corner of the key they pressed, where no
 * cursor names them (`Presence` guideline, CollabMobile mockup).
 */
export const PEER_INITIAL_CLASS = 'e-key__peer-initial';
