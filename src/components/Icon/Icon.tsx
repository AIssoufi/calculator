/** Props of {@link Icon}. */
interface IconProps {
  /**
   * Outline of the icon, drawn in a square of 24 as the mockups write the Lucide icons of the design
   * system (« Iconographie »), each shape joined to one path from an absolute move.
   */
  path?: string;
  /**
   * Address of the symbol of `index.html` that draws the icon in place of `path`, such as
   * `#share-icon`: the icons of the first page whose outline is long sit there, out of the main
   * script and its budget (deviation #383). The symbol takes the stroke of the icon.
   */
  symbol?: string;
}

/** Side of the square the outlines of the icons are drawn in. */
const ICON_VIEW_BOX = '0 0 24 24';

/**
 * Renders a Lucide icon of the design system, in the color of its text, hidden from assistive
 * technologies: the button or the text around it names it. Its size and its stroke come from the
 * styles of its parent, such as `icon-md` and `icon-stroke` in a 44px button.
 */
export function Icon({ path = '', symbol }: IconProps) {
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
      {symbol ? <use href={symbol} /> : <path d={path} />}
    </svg>
  );
}
