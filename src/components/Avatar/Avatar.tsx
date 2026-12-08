import type { ParticipantColor } from '../../features/session/types';
import { getInitial } from '../../features/session/utils';
import { SIZE_CLASSES } from './constants';
import type { AvatarSize } from './types';
import './Avatar.css';

/** Props of {@link Avatar}. */
interface AvatarProps {
  /** First name of the participant, whose initial the avatar shows. Empty by default. */
  name?: string;
  /** Color of the participant: white for the host. @default 'ink' */
  color?: ParticipantColor;
  /** Size of the avatar. @default 'md' */
  size?: AvatarSize;
  /**
   * Whether the participant is the person of this browser, drawn outlined on the dark of the page
   * rather than filled with their color (`e-avatar--me`). @default false
   */
  isSelf?: boolean;
  /**
   * Whether the avatar is hidden from assistive technologies, where a label or a heading next to
   * it already names the person, such as the button of the account. @default false
   */
  isDecorative?: boolean;
}

/**
 * Renders the avatar of a participant of a session (`Presence` guideline), or of the signed-in
 * user: their initial on a disc in their color, which glows, or outlined for the person of this
 * browser, never a photo, which the app neither keeps nor loads (decision 0017). The text around
 * it names the person, so the avatar holds only the initial.
 */
export function Avatar({
  name = '',
  color = 'ink',
  size = 'md',
  isSelf = false,
  isDecorative = false
}: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size] ?? '';
  const selfClass = isSelf ? ' e-avatar--me' : '';

  return (
    <span
      className={`e-avatar is-${color}${sizeClass}${selfClass}`}
      aria-hidden={isDecorative || undefined}
    >
      {getInitial(name)}
    </span>
  );
}
