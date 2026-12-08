import { getInitial } from '../utils/user';
import './Avatar.css';

/** Size of an {@link Avatar}. */
export type AvatarSize = 'md' | 'lg';

/** Props of {@link Avatar}. */
interface AvatarProps {
  /** The name of the user, whose initial the avatar shows. @default '' */
  name?: string;
  /**
   * The size of the avatar: `md`, a target of `hit-min` in the header and the history sheet
   * (MainSignedIn mockup), `lg` on « Mon compte » (Account mockup). @default 'md'
   */
  size?: AvatarSize;
}

/**
 * Renders the avatar of the signed-in user, `e-avatar--me` of the design system: the initial of
 * the name in a disc, never a photo, which the app neither keeps nor loads (decision 0017). Hidden
 * from assistive technologies: the button or the heading next to it names the user.
 */
export function Avatar({ name = '', size = 'md' }: AvatarProps) {
  return (
    <span className={`e-avatar e-avatar--me avatar avatar--${size}`} aria-hidden="true">
      {getInitial(name)}
    </span>
  );
}
