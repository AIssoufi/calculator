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
}

/**
 * Renders the avatar of a participant of a session (`Presence` guideline): their initial on a disc
 * in their color, which glows, or outlined for the person of this browser. The text around it
 * names the participant, so the avatar holds only the initial.
 */
export function Avatar({ name = '', color = 'ink', size = 'md', isSelf = false }: AvatarProps) {
  const sizeClass = SIZE_CLASSES[size] ?? '';
  const selfClass = isSelf ? ' e-avatar--me' : '';

  return <span className={`e-avatar is-${color}${sizeClass}${selfClass}`}>{getInitial(name)}</span>;
}
