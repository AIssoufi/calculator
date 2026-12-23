import { render } from '@testing-library/react';

import indexHtml from '../../../index.html?raw';
import { SIGN_IN_ICON_SYMBOL } from '../../features/account/constants';
import { NOTE_ICON_SYMBOL } from '../../features/history/constants';
import { HISTORY_ICON_SYMBOL } from '../../features/history/HistoryButton/constants';
import { USER_PLUS_ICON_SYMBOL } from '../../features/session/InviteButton/constants';
import { SETTINGS_BUTTONS } from '../../features/settings/SettingsButton/constants';
import { SHARE_ICON_SYMBOL } from '../../features/share/constants';
import { ALERT_ICON_SYMBOL, CHECK_ICON_SYMBOL } from '../../features/toast/constants';
import { Icon } from './Icon';

/** Outline of the `x` icon of Lucide. */
const X_PATH = 'M18 6 6 18M6 6l12 12';

/** The page of the app, as the browser reads it, where the symbols of the icons sit. */
const page = new DOMParser().parseFromString(indexHtml, 'text/html');

describe('Icon', () => {
  it('draws its outline in the color of its text, hidden from assistive technologies', () => {
    const { container } = render(<Icon path={X_PATH} />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg?.querySelector('path')).toHaveAttribute('d', X_PATH);
  });

  it('draws nothing without outline, rather than failing', () => {
    const { container } = render(<Icon />);

    expect(container.querySelector('path')).toHaveAttribute('d', '');
  });

  it('draws the symbol it is given in place of an outline, in the same stroke', () => {
    const { container } = render(<Icon path={X_PATH} symbol="#share-icon" />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg?.querySelector('use')).toHaveAttribute('href', '#share-icon');
    expect(svg?.querySelector('path')).toBeNull();
  });

  it('keeps to its outline with an empty symbol', () => {
    const { container } = render(<Icon path={X_PATH} symbol="" />);

    expect(container.querySelector('path')).toHaveAttribute('d', X_PATH);
    expect(container.querySelector('use')).toBeNull();
  });

  it.each([
    { name: 'share-2', symbol: SHARE_ICON_SYMBOL, start: 'M21 5a3 3' },
    { name: 'user-plus', symbol: USER_PLUS_ICON_SYMBOL, start: 'M16 21v-2a4 4' },
    { name: 'keyboard', symbol: SETTINGS_BUTTONS.shortcuts.iconSymbol, start: 'M4 4h16a2 2' },
    { name: 'settings-2', symbol: SETTINGS_BUTTONS.effects.iconSymbol, start: 'M20 7h-9' },
    { name: 'history', symbol: HISTORY_ICON_SYMBOL, start: 'M3 12a9 9' },
    { name: 'log-in', symbol: SIGN_IN_ICON_SYMBOL, start: 'M15 3h4a2 2' },
    { name: 'check', symbol: CHECK_ICON_SYMBOL, start: 'M20 6 9 17' },
    { name: 'circle-alert', symbol: ALERT_ICON_SYMBOL, start: 'M12 2a10 10' },
    { name: 'sticky-note', symbol: NOTE_ICON_SYMBOL, start: 'M16 3H5a2 2' }
  ])('finds the symbol of $name in the page, without a color of its own', ({ symbol, start }) => {
    const shape = page.querySelector(`div[hidden] > svg > symbol${symbol}`);
    const paths = Array.from(shape?.querySelectorAll('path') ?? []);

    // A parsed page has no window, which the matchers of jest-dom need: its attributes are read.
    expect(shape?.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(paths.map(path => path.getAttributeNames())).toEqual([['d']]);
    expect(paths[0]?.getAttribute('d')?.startsWith(start)).toBe(true);
  });
});
