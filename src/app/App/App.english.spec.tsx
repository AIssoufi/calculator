import { act, screen, within } from '@testing-library/react';

import { stubMatchMedia } from '../../features/effects/testUtils';
import { prepareExplanationButton } from '../../features/explanation/testUtils';
import { setLanguage } from '../../features/language/language';
import { chooseLanguage } from '../../features/language/languageSlice';
import { ENGLISH_TRANSLATIONS } from '../english';
import { renderWithStore } from '../testUtils';
import App from './App';

prepareExplanationButton();

/** Attributes whose text a user reads or hears. */
const READ_ATTRIBUTES = ['aria-label', 'title', 'alt', 'placeholder', 'aria-description'];

/** Every text of the page at rest on a phone, in its order, the digits left out. */
const TEXTS_AT_REST = [
  'Calculator',
  'Calculate together',
  'Keyboard shortcuts',
  'Shortcuts  ?',
  'Settings',
  'History',
  'History  H',
  'Sign in',
  'Copy the result',
  'Calculates left to right',
  'AC, clear all',
  'AC',
  'Change sign',
  'Percent',
  'Divide',
  'Multiply',
  'Minus',
  'Plus',
  'Decimal point',
  'Equals',
  'Project overview',
  'Source code',
  'By Issoufi Adam',
  'Tools'
];

/** Renders the app in English, laid out as on a phone, where the history is a sheet. */
const renderEnglishApp = (options: { clipboard?: { writeText: () => Promise<void> } } = {}) => {
  stubMatchMedia(false);
  setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });

  return renderWithStore({ ui: <App />, ...options });
};

/** Lists the texts of the page that hold a word, the attributes that a screen reader reads too. */
const listWords = (container: HTMLElement) => {
  const texts = [...container.querySelectorAll('*')].flatMap(element => [
    ...[...element.childNodes]
      .filter(node => node.nodeType === Node.TEXT_NODE)
      .map(node => node.textContent ?? ''),
    ...READ_ATTRIBUTES.map(name => element.getAttribute(name) ?? '')
  ]);

  return [...new Set(texts.map(text => text.trim()).filter(text => /\p{L}/u.test(text)))];
};

const getBody = () => screen.getByRole('region', { name: 'Calculator' });

const getResult = () => within(getBody()).getByRole('status');

describe('App in English', () => {
  const { lang } = document.documentElement;
  const { title } = document;

  afterEach(() => {
    document.documentElement.lang = lang;
    document.title = title;
    vi.unstubAllGlobals();
  });

  it('writes every text of the page at rest in English', () => {
    const { container } = renderEnglishApp();

    expect(listWords(container).sort()).toEqual([...TEXTS_AT_REST].sort());
  });

  it.each([
    ['1250.5', '1,250.5'],
    ['1250,5', '1,250.5'],
    ['1234567*1000=', '1,234,567,000'],
    ['6/0{Enter}', 'Error'],
    ['50%', '0.5']
  ])('shows %j typed on the keyboard as %j on the screen', async (keys, expected) => {
    const { user } = renderEnglishApp();

    await user.keyboard(keys);

    expect(getResult().textContent).toBe(expected);
  });

  it('shows a point on the decimal key, which types it', async () => {
    const { user } = renderEnglishApp();
    const decimalKey = within(getBody()).getByRole('button', { name: 'Decimal point' });

    expect(decimalKey).toHaveTextContent(/^\.$/);

    await user.click(within(getBody()).getByRole('button', { name: '7' }));
    await user.click(decimalKey);

    expect(getResult().textContent).toBe('7.');
  });

  it('names the key C, which clears the entry after a digit', async () => {
    const { user } = renderEnglishApp();

    await user.keyboard('7');

    expect(within(getBody()).getByRole('button', { name: 'C, clear entry' })).toBeInTheDocument();
  });

  it('turns from French to English and back in the middle of a calculation', async () => {
    stubMatchMedia(false);
    const { user, store } = renderWithStore({ ui: <App /> });

    await user.keyboard('2*3=1250,5+7,5');

    act(() => {
      store.dispatch(chooseLanguage('en'));
    });

    const calculator = await screen.findByRole('region', { name: 'Calculator' });

    expect(within(calculator).getByRole('status').textContent).toBe('7.5');
    expect(within(calculator).getByText(/1,250\.5/)).toBeInTheDocument();
    expect(store.getState().history.entries).toHaveLength(1);

    act(() => {
      store.dispatch(chooseLanguage('fr'));
    });

    const calculatrice = await screen.findByRole('region', { name: 'Calculatrice' });

    expect(within(calculatrice).getByRole('status').textContent).toBe('7,5');

    await user.keyboard('=');

    expect(within(calculatrice).getByRole('status')).toHaveTextContent('1 258');
    expect(store.getState().history.entries).toHaveLength(2);
  });

  it('copies the result with a point and without the thousands separator', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { user } = renderEnglishApp({ clipboard: { writeText } });

    await user.keyboard('2501.5');
    await user.click(screen.getByRole('button', { name: 'Copy the result' }));

    expect(writeText).toHaveBeenCalledWith('2501.5');
    expect(await screen.findByText('Copied')).toBeInTheDocument();
  });

  it('says that a copy failed', async () => {
    const writeText = vi.fn(() => Promise.reject(new DOMException('Denied', 'NotAllowedError')));
    const { user } = renderEnglishApp({ clipboard: { writeText } });

    await user.keyboard('2501.5');
    await user.click(screen.getByRole('button', { name: 'Copy the result' }));

    expect(await screen.findByText('Copy failed')).toBeInTheDocument();
  });

  it('asks why after a result that the priority of the operations would change', async () => {
    const { user } = renderEnglishApp();

    await user.keyboard('2+3*4=');

    expect(screen.getByRole('button', { name: 'Why this result?' })).toBeInTheDocument();
  });

  it('offers to add a note after =', async () => {
    const { user } = renderEnglishApp();

    await user.keyboard('2+3=');

    expect(screen.getByRole('button', { name: 'Add a note' })).toBeInTheDocument();
  });
});
