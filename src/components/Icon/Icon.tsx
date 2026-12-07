/** Props of {@link Icon}. */
interface IconProps {
  /**
   * Outline of the icon, drawn in a square of 24 as the mockups write the Lucide icons of the design
   * system (« Iconographie »), each shape joined to one path from an absolute move.
   */
  path?: string;
}

/** Side of the square the outlines of the icons are drawn in. */
const ICON_VIEW_BOX = '0 0 24 24';

/**
 * Renders a Lucide icon of the design system, in the color of its text, hidden from assistive
 * technologies: the button or the text around it names it. Its size and its stroke come from the
 * styles of its parent, such as `icon-md` and `icon-stroke` in a 44px button.
 */
export function Icon({ path = '' }: IconProps) {
  return (
    <svg
      viewBox={ICON_VIEW_BOX}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={path} />
    </svg>
  );
}
