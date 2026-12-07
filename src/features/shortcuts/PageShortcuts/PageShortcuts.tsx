import { usePageShortcuts } from '../hooks';

/**
 * Listens to the shortcuts of the page, H, Ctrl C or ⌘C and `?`, and renders nothing. A component
 * of its own, so that only it renders again when the sheet of the history opens or the layout
 * changes, not the whole page. Must be rendered once, inside a react-redux `<Provider>`.
 */
export function PageShortcuts() {
  usePageShortcuts();

  return null;
}
