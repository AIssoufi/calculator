import type { EffectsSetting } from '../../../effects/types';
import type { TextsByLanguage } from '../../../language/language';

/** Texts of the setting of the effects. */
export interface EffectsControlTexts {
  /** Title of the setting, which names its group of buttons. */
  title: string;
  /** Description of the setting, under its title. */
  description: string;
  /** Labels of the segments, by the setting that they choose. */
  options: Readonly<Record<EffectsSetting, string>>;
}

/** Texts of the setting « Effets », as in the Settings mockup. */
export const EFFECTS_CONTROL_TEXTS: TextsByLanguage<EffectsControlTexts> = Object.freeze({
  fr: {
    title: 'Effets',
    description:
      'Particules et ondes à chaque touche. Désactivés par défaut si votre système réduit les animations.',
    options: { full: 'Plein', soft: 'Doux', off: 'Désactivés' }
  },
  en: {
    title: 'Effects',
    description:
      'Particles and ripples on every key. Off by default if your system reduces motion.',
    options: { full: 'Full', soft: 'Soft', off: 'Off' }
  }
});
