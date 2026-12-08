import type { ParticipantColor } from '../../types';
import { getInitial } from '../../utils';
import './Avatar.css';

/** Sizes of an avatar: the 28px of the header, or the 56px of the page « Rejoindre ». */
type AvatarSize = 'md' | 'lg';

/** Props of {@link Avatar}. */
interface AvatarProps {
  /** First name of the participant, whose initial the avatar shows. Empty by default. */
  name?: string;
  /** Color of the participant: white for the host. @default 'ink' */
  color?: ParticipantColor;
  /** Size of the avatar. @default 'md' */
  size?: AvatarSize;
}

/**
 * Renders the avatar of a participant of a session (`Presence` guideline): their initial on a disc
 * in their color, which glows. The text around it names the participant, so the avatar holds
 * only the initial.
 */
export function Avatar({ name = '', color = 'ink', size = 'md' }: AvatarProps) {
  const sizeClass = size === 'lg' ? ' e-avatar--lg' : '';

  return <span className={`e-avatar is-${color}${sizeClass}`}>{getInitial(name)}</span>;
}
