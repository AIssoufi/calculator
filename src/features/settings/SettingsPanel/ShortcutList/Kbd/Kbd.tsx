import { Icon } from '../../../../../components/Icon';
import type { ShortcutKey } from '../types';
import './Kbd.css';

/** Props of {@link Kbd}. */
interface KbdProps {
  /** The key; nothing renders without one. */
  shortcutKey?: ShortcutKey;
}

/**
 * Renders a key of the physical keyboard (`Kbd` guideline): its text, or its icon with its name
 * hidden for screen readers, since an icon has none and no font draws ⌘ nor ⌫.
 *
 * @example <Kbd shortcutKey={{ label: 'Échap' }} />
 */
export function Kbd({ shortcutKey }: KbdProps) {
  const label = shortcutKey?.label ?? '';
  const iconPath = shortcutKey?.iconPath ?? '';

  const hasNothingToShow = label === '' && iconPath === '';
  const isText = iconPath === '';

  if (hasNothingToShow) {
    return null;
  }

  if (isText) {
    return <kbd className="e-kbd">{label}</kbd>;
  }

  return (
    <kbd className="e-kbd e-kbd--icon">
      <Icon path={iconPath} />
      <span className="visually-hidden">{label}</span>
    </kbd>
  );
}
