import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';

import App from './App';
import { stubMatchMedia } from '../../features/effects/testUtils';
import { prepareExplanationButton } from '../../features/explanation/testUtils';
import { setupStore } from '../store';
import { prepareLazyChunk, renderWithStore } from '../testUtils';

prepareLazyChunk(() => import('../../features/session/sessionCode'));
prepareExplanationButton();

const NNBSP = '\u202F';
const MINUS = '\u2212';

// Labels of the keys in the order Tab reaches them: the reading order, row by row.
const KEY_LABELS = [
  'AC',
  '±',
  '%',
  '÷',
  '7',
  '8',
  '9',
  '×',
  '4',
  '5',
  '6',
  '−',
  '1',
  '2',
  '3',
  '+',
  '0',
  ',',
  '='
];

// Accessible names of the keys whose label is a symbol or an abbreviation; a digit is named by
// its label.
const KEY_NAMES: Record<string, string> = {
  AC: 'AC, tout effacer',
  C: 'C, effacer la saisie',
  '±': 'Changer de signe',
  '%': 'Pourcentage',
  '÷': 'Diviser',
  '×': 'Multiplier',
  '−': 'Moins',
  '+': 'Plus',
  ',': 'Virgule',
  '=': 'Égal'
};

// Sets user-event up before the render, as its docs advise, and returns it with the render result.
const renderApp = () => ({
  user: userEvent.setup(),
  ...render(
    <Provider store={setupStore()}>
      <App />
    </Provider>
  )
});

// Lays the page out as on a phone, below `bp-wide`, where the history is a sheet: jsdom matches
// media queries on a screen of 1024 × 768, where the panel of the history beside the calculator
// adds its search and its sign-in to the order of Tab, and where H toggles that panel.
const layOutAsPhone = () => stubMatchMedia(false);

const getBody = () => screen.getByRole('region', { name: 'Calculatrice' });

const getKey = (label: string) =>
  within(getBody()).getByRole('button', { name: KEY_NAMES[label] ?? label });

const getResult = () => within(getBody()).getByRole('status');

const getExpression = () => getBody().querySelector('.e-screen__expr');

// The keys that screen readers read as pressed: the armed operator, if any.
const getPressedKeys = () => within(getBody()).queryAllByRole('button', { pressed: true });

describe('App', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders the header, the calculator and the footer, in that order', () => {
    renderApp();
    const banner = screen.getByRole('banner');
    const main = screen.getByRole('main');
    const contentInfo = screen.getByRole('contentinfo');

    expect(banner.compareDocumentPosition(main)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(main.compareDocumentPosition(contentInfo)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('shows the heading of the page in the header', () => {
    renderApp();

    expect(
      within(screen.getByRole('banner')).getByRole('heading', { level: 1, name: 'Calculatrice' })
    ).toBeInTheDocument();
  });

  it('announces the result alone, showing 0', () => {
    renderApp();

    expect(screen.getAllByRole('status')).toEqual([getResult()]);
    expect(getResult()).toHaveTextContent(/^0$/);
  });

  it.each(KEY_LABELS)('renders the %s key of the keypad, showing its label', label => {
    renderApp();

    expect(getKey(label).textContent).toBe(label);
  });

  it('reaches the tools of the header, the explanation, the copy of the result, each key in order, then the links of the footer', async () => {
    layOutAsPhone();
    const { user } = renderApp();

    for (const name of [
      'Se connecter',
      'Calculer à plusieurs',
      'Raccourcis clavier',
      'Réglages',
      'Historique',
      'Calcul de gauche à droite',
      'Copier le résultat'
    ]) {
      await user.tab();

      expect(screen.getByRole('button', { name })).toHaveFocus();
    }

    for (const label of KEY_LABELS) {
      await user.tab();

      expect(getKey(label)).toHaveFocus();
    }

    for (const name of ['Présentation du projet (en anglais)', 'Code source', 'Par Issoufi Adam']) {
      await user.tab();

      expect(screen.getByRole('link', { name })).toHaveFocus();
    }
  });

  it('shows the pressed digits on the screen', async () => {
    const { user } = renderApp();

    await user.click(getKey('7'));
    await user.click(getKey('3'));

    expect(getResult()).toHaveTextContent(/^73$/);
  });

  it('turns AC into C after a digit, and C brings the screen back to 0', async () => {
    const { user } = renderApp();

    await user.click(getKey('7'));
    await user.click(getKey('C'));

    expect(getResult()).toHaveTextContent(/^0$/);
    expect(getKey('AC')).toBeInTheDocument();
  });

  it('shows the expression above the result', async () => {
    const { user } = renderApp();

    for (const label of ['4', '8', '×', '3', '+', '1', '2']) {
      await user.click(getKey(label));
    }

    expect(getExpression()).toHaveTextContent('48 × 3 +');
    expect(getExpression()?.querySelector('.op')).toHaveTextContent(/^\+$/);

    await user.click(getKey('='));

    expect(getExpression()).toHaveTextContent('48 × 3 + 12 =');
    expect(getResult()).toHaveTextContent(/^156$/);
  });

  it('shows the operator pending after 5 +, its key pressed for screen readers', async () => {
    const { user } = renderApp();

    await user.click(getKey('5'));
    await user.click(getKey('+'));

    expect(getPressedKeys()).toEqual([getKey('+')]);
    expect(getKey('+')).toHaveClass('is-armed');
    expect(getExpression()).toHaveTextContent(/^5 \+$/);
    expect(getExpression()?.querySelector('.op')).toHaveTextContent(/^\+$/);
    expect(getResult()).toHaveTextContent(/^5$/);

    await user.click(getKey('5'));

    expect(getKey('+')).toHaveAttribute('aria-pressed', 'false');
    expect(getKey('+')).not.toHaveClass('is-armed');
    expect(getPressedKeys()).toEqual([]);
    expect(getExpression()).toHaveTextContent(/^5 \+$/);
  });

  it('presses the operator typed on the keyboard, and the last of two', async () => {
    const { user } = renderApp();

    await user.keyboard('5+');

    expect(getPressedKeys()).toEqual([getKey('+')]);

    await user.keyboard('*');

    expect(getPressedKeys()).toEqual([getKey('×')]);
    expect(getExpression()).toHaveTextContent(/^5 ×$/);
  });

  // Labels of the keys to click, separated by spaces: `×` multiplies and `−` subtracts.
  it.each([
    ['5 =', '5'],
    ['2 + 3 + 4 =', '9'],
    ['2 + 3 × 4 =', '20'],
    ['2 + 3 +', '5'],
    ['0 − 5 − 1 =', `${MINUS}6`],
    ['5 × 0 + 2 =', '2'],
    // After `=` the clear key reads C, and AC once the result is cleared.
    ['9 − 3 = C AC 5 =', '5'],
    ['2 + 3 = 7 + 1 =', '8'],
    ['2 + 3 = 4 =', '4'],
    ['1 , 0 5', '1,05'],
    ['0 , 0 5', '0,05'],
    ['1 , 2 , 3', '1,23'],
    ['5 + 1 , =', '6'],
    ['6 ÷ 0 =', 'Erreur'],
    ['0 , 1 + 0 , 2 =', '0,3'],
    ['± 5', `${MINUS}5`],
    ['2 + 3 C 4 =', '6'],
    ['5 0 %', '0,5'],
    ['1 2 5 0 0 0 0', `1${NNBSP}250${NNBSP}000`]
  ])('shows %j as %j on the screen', async (sequence, expected) => {
    const { user } = renderApp();

    for (const label of sequence.split(' ')) {
      await user.click(getKey(label));
    }

    expect(getResult().textContent).toBe(expected);
  });

  // Keys typed with user-event: `{Enter}`, `{Escape}` and `{Backspace}` name the special keys.
  it.each([
    ['5=', '5'],
    ['2+3+4{Enter}', '9'],
    ['2+3*4=', '20'],
    ['0-5-1{Enter}', `${MINUS}6`],
    // Escape presses the clear key, which clears the result, then everything.
    ['9-3={Escape}{Escape}5=', '5'],
    ['2+3{Backspace}4=', '6'],
    ['1,05', '1,05'],
    ['0.1+0.2=', '0,3'],
    ['6/0{Enter}', 'Erreur'],
    ['50%', '0,5'],
    // Ctrl and `-` zooms out in the browser, so it subtracts nothing.
    ['8{Control>}-{/Control}2', '82']
  ])('shows %j typed on the keyboard as %j on the screen', async (keys, expected) => {
    const { user } = renderApp();

    await user.keyboard(keys);

    expect(getResult().textContent).toBe(expected);
  });

  it('shows a key pressed while its keyboard shortcut is held', async () => {
    const { user } = renderApp();

    await user.keyboard('{7>}');

    expect(getKey('7')).toHaveClass('is-pressed');

    await user.keyboard('{/7}');

    expect(getKey('7')).not.toHaveClass('is-pressed');
  });

  it('presses the focused key with Enter, such as ±, which has no shortcut', async () => {
    const { user } = renderApp();

    await user.keyboard('5');
    // « Se connecter », « Calculer à plusieurs », « Raccourcis clavier », « Réglages », « Historique »,
    // « Copier le résultat », C, then ±.
    const tabsToSignKey = 8;

    for (let press = 0; press < tabsToSignKey; press += 1) {
      await user.tab();
    }
    await user.keyboard('{Enter}');

    expect(getKey('±')).toHaveFocus();
    expect(getResult().textContent).toBe(`${MINUS}5`);
  });

  it('presses = with Enter after a key is clicked, since the click gives the focus back', async () => {
    const { user } = renderApp();

    await user.keyboard('2+');
    await user.click(getKey('3'));
    await user.keyboard('{Enter}');

    expect(getResult()).toHaveTextContent(/^5$/);
  });

  it('copies the result with Ctrl C as a spreadsheet reads it, and says so', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { user } = renderWithStore({ ui: <App />, clipboard: { writeText } });

    await user.keyboard('1250,75*2=');
    await user.keyboard('{Control>}c{/Control}');

    expect(getResult().textContent).toBe(`2${NNBSP}501,5`);
    expect(writeText).toHaveBeenCalledExactlyOnceWith('2501,5');
    expect(await screen.findByText('Copié')).toBeInTheDocument();
  });

  it('opens the history with H, the screen unchanged', async () => {
    layOutAsPhone();
    const { store, user } = renderWithStore({ ui: <App /> });

    await user.keyboard('7h');

    expect(store.getState().historyView.isSheetOpen).toBe(true);
    expect(getResult().textContent).toBe('7');
  });

  it('shows the page of a shared session at an invitation link, from its code loaded on demand', async () => {
    window.history.replaceState(null, '', '/s/abc');

    try {
      const { container } = renderApp();

      await act(() => vi.dynamicImportSettled());

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Cette session n’existe plus' })
      ).toBeInTheDocument();
      expect(container.querySelector('.app')).toBeNull();
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });
});
