import {
  GITHUB_LOGO_PATH,
  GITHUB_LOGO_VIEW_BOX,
  SOURCE_CODE_LABEL,
  SOURCE_CODE_URL
} from './constants';
import './Footer.css';

/**
 * Renders the footer of the page: only the link « Code source sur GitHub » to the repository of the
 * app, after its GitHub logo, which screen readers skip.
 */
export function Footer() {
  return (
    <footer className="footer">
      <a className="footer__link" href={SOURCE_CODE_URL}>
        <svg
          viewBox={GITHUB_LOGO_VIEW_BOX}
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
        >
          <path d={GITHUB_LOGO_PATH} />
        </svg>
        {SOURCE_CODE_LABEL}
      </a>
    </footer>
  );
}
