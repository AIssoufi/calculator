import type { ReactNode } from 'react';

import { getTexts } from '../../../features/language/language';
import { APP_TEXTS } from '../texts';
import { AUTHOR_URL, PRESENTATION_LANGUAGE, PRESENTATION_URL, SOURCE_CODE_URL } from './constants';

import './Footer.css';

/** Props of {@link Footer}. */
interface FooterProps {
  /**
   * Tools of a phone in portrait, above the links, such as « Quitter » and « Inviter quelqu'un
   * d'autre » of a shared session, which the header holds elsewhere (CollabMobile mockup). Nothing
   * by default.
   */
  tools?: ReactNode;
}

/**
 * Renders the footer of the page: the link to the presentation of the project, the README of its
 * repository, then the link « Code source » to the repository, after its GitHub logo, which screen
 * readers skip, then the link « Par Issoufi Adam » to the site of the author, on the right of a
 * tablet or a desktop. On a phone in portrait, the tools it is given come above the links. The logo
 * is the symbol `github-logo` of `index.html`, in the color of the link: its path stays out of the
 * main script (deviation #383). The static pages, which run no script, write the same links in HTML.
 */
export function Footer({ tools }: FooterProps) {
  const texts = getTexts(APP_TEXTS);

  return (
    <footer className="footer">
      {tools && <div className="footer__tools">{tools}</div>}
      <div className="footer__links">
        <a className="footer__link" href={PRESENTATION_URL} hrefLang={PRESENTATION_LANGUAGE}>
          {texts.presentation}
        </a>
        <a className="footer__link" href={SOURCE_CODE_URL}>
          <svg aria-hidden="true">
            <use href="#github-logo" />
          </svg>
          {texts.sourceCode}
        </a>
        <a className="footer__link" href={AUTHOR_URL}>
          {texts.author}
        </a>
      </div>
    </footer>
  );
}
