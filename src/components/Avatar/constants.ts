import type { AvatarSize } from './types';

/** Class of each size of an avatar, none for the 28px of the design system. */
export const SIZE_CLASSES: Readonly<Record<AvatarSize, string>> = Object.freeze({
  sm: ' e-avatar--sm',
  md: '',
  target: ' e-avatar--target',
  lg: ' e-avatar--lg'
});
