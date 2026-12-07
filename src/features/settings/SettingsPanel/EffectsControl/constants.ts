import type { EffectsSetting } from '../../../effects/types';

/** Title of the setting, which names its group of buttons, as in the Settings mockup. */
export const EFFECTS_TITLE = 'Effets';

/** Description of the setting, under its title, as in the Settings mockup. */
export const EFFECTS_DESCRIPTION =
  'Particules et ondes à chaque touche. Désactivés par défaut si votre système réduit les animations.';

/** A segment of the control: a setting of the effects and its label. */
export interface EffectsOption {
  /** The setting the segment chooses. */
  setting: EffectsSetting;
  /** Label of the segment. */
  label: string;
}

/** The segments of the control, in the order of the Settings mockup. */
export const EFFECTS_OPTIONS: readonly EffectsOption[] = Object.freeze([
  { setting: 'full', label: 'Plein' },
  { setting: 'soft', label: 'Doux' },
  { setting: 'off', label: 'Désactivés' }
]);
