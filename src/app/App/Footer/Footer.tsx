import {
  GITHUB_LOGO_PATH,
  GITHUB_LOGO_VIEW_BOX,
  SOURCE_CODE_LABEL,
  SOURCE_CODE_URL
} from './constants';
import type { ReactNode } from 'react';

import './Footer.css';

/** Props of {@link Footer}. */
interface FooterProps {
  /**
   * Tools of a phone in portrait, above the link, such as « Quitter » and « Inviter quelqu'un
   * d'autre » of a shared session, which the header holds elsewhere (CollabMobile mockup). Nothing
   * by default.
   */
  tools?: ReactNode;
}

/**
 * Renders the footer of the page: the link « Code source sur GitHub » to the repository of the app,
 * after its GitHub logo, which screen readers skip, and, on a phone in portrait, the tools it is
 * given above it.
 */
export function Footer({ tools }: FooterProps) {
  return (
    <footer className="footer">
      {tools && <div className="footer__tools">{tools}</div>}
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
