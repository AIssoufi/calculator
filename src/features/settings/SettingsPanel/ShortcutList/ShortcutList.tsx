import { Fragment, type Ref } from 'react';

import { getTexts } from '../../../language/language';
import { isApplePlatform } from '../../../shortcuts/utils';
import { SHORTCUTS_SECTION_ID } from '../../constants';
import { SETTINGS_TEXTS } from '../../texts';
import { Kbd } from './Kbd';
import { getJoinerText, getShortcutRows } from './utils';
import './ShortcutList.css';

/** Props of {@link ShortcutList}. */
interface ShortcutListProps {
  /** Reference to the heading, which the panel scrolls to when it opens on the list. */
  headingRef?: Ref<HTMLHeadingElement>;
}

/**
 * Renders the list of the keyboard shortcuts of the Settings mockup, under its heading « Raccourcis
 * clavier » with `id="raccourcis"`: each row names an action, then its keys, joined by « ou », by
 * « + » for a combination, or by a gap. The copy reads ⌘ + C on a Mac, and Ctrl + C elsewhere.
 */
export function ShortcutList({ headingRef }: ShortcutListProps) {
  const rows = getShortcutRows(isApplePlatform(navigator.platform));

  return (
    <section className="shortcut-list" aria-labelledby={SHORTCUTS_SECTION_ID}>
      <h3 ref={headingRef} id={SHORTCUTS_SECTION_ID} className="e-caption shortcut-list__heading">
        {getTexts(SETTINGS_TEXTS).shortcuts}
      </h3>
      <dl className="shortcut-list__rows">
        {rows.map(({ id, action, keys, joiner }) => {
          const joinerText = getJoinerText(joiner);

          return (
            <div key={id} className="shortcut-list__row">
              <dt>{action}</dt>
              <dd className="shortcut-list__keys">
                {keys.map((shortcutKey, index) => {
                  const hasJoinerBefore = index > 0 && joinerText !== '';

                  return (
                    <Fragment key={shortcutKey.label}>
                      {hasJoinerBefore && <span>{joinerText}</span>}
                      <Kbd shortcutKey={shortcutKey} />
                    </Fragment>
                  );
                })}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
