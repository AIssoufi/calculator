import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';

import { setupStore } from '../../../../app/store';
import { selectDisplayValue } from '../../calculatorSlice';
import { KeyPad } from './KeyPad';

/** Accessible names of the keys in reading order, which is also the order of Tab. */
const KEY_NAMES = [
  'AC, tout effacer',
  'Changer de signe',
  'Pourcentage',
  'Diviser',
  '7',
  '8',
  '9',
  'Multiplier',
  '4',
  '5',
  '6',
  'Moins',
  '1',
  '2',
  '3',
  'Plus',
  '0',
  'Virgule',
  'Égal'
];

/** Labels of the keys in reading order. */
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
  '+'
];

const renderKeyPad = () => {
  const store = setupStore();
  const { container } = render(
    <Provider store={store}>
      <KeyPad />
    </Provider>
  );
  return { container, store, user: userEvent.setup() };
};

const getKey = (name: string) => screen.getByRole('button', { name });

/** Accessible names of the operator keys in reading order, the only toggle buttons. */
const OPERATOR_NAMES = ['Diviser', 'Multiplier', 'Moins', 'Plus'];

/** Gives the names of the keys that screen readers read as pressed, in reading order. */
const getPressedOperators = () =>
  screen.queryAllByRole('button', { pressed: true }).map(key => key.getAttribute('aria-label'));

describe('KeyPad', () => {
  it('renders the 19 keys in reading order, with their names and labels', () => {
    renderKeyPad();
    const keys = screen.getAllByRole('button');

    expect(keys.map(key => key.getAttribute('aria-label') ?? key.textContent)).toEqual(KEY_NAMES);
    expect(keys.map(key => key.textContent)).toEqual([...KEY_LABELS, '0', ',', '=']);
  });

  it('renders the keys as the children of one grid', () => {
    const { container } = renderKeyPad();
    const grid = container.querySelector('.e-keys');

    expect(grid?.children).toHaveLength(KEY_NAMES.length);
  });

  it('gives each key the identifier that the effects of its action start from', () => {
    renderKeyPad();
    const keys = screen.getAllByRole('button');

    expect(keys.map(key => key.dataset.keyId)).toEqual([
      'clear',
      'toggle-sign',
      'percent',
      'operator-/',
      'digit-7',
      'digit-8',
      'digit-9',
      'operator-*',
      'digit-4',
      'digit-5',
      'digit-6',
      'operator--',
      'digit-1',
      'digit-2',
      'digit-3',
      'operator-+',
      'digit-0',
      'decimal-point',
      'equals'
    ]);
  });

  it.each([
    ['AC, tout effacer', 'e-key e-key--fn'],
    ['Changer de signe', 'e-key e-key--fn'],
    ['Diviser', 'e-key e-key--op'],
    ['7', 'e-key e-key--digit'],
    ['0', 'e-key e-key--digit e-key--wide'],
    ['Virgule', 'e-key e-key--digit'],
    ['Égal', 'e-key e-key--eq']
  ])('gives the key %j the classes %j', (name, classes) => {
    renderKeyPad();

    expect(getKey(name)).toHaveClass(classes, { exact: true });
  });

  it('turns AC into C after a digit, and C back into AC once the entry is cleared', async () => {
    const { user } = renderKeyPad();

    await user.click(getKey('7'));

    expect(getKey('C, effacer la saisie')).toHaveTextContent(/^C$/);

    await user.click(getKey('C, effacer la saisie'));

    expect(getKey('AC, tout effacer')).toHaveTextContent(/^AC$/);
  });

  it('arms the pending operator until its operand is typed', async () => {
    const { user } = renderKeyPad();

    await user.click(getKey('2'));
    await user.click(getKey('Plus'));

    expect(getKey('Plus')).toHaveClass('is-armed');
    expect(getKey('Moins')).not.toHaveClass('is-armed');
    expect(getPressedOperators()).toEqual(['Plus']);

    await user.click(getKey('Moins'));

    expect(getKey('Moins')).toHaveClass('is-armed');
    expect(getKey('Plus')).not.toHaveClass('is-armed');
    expect(getPressedOperators()).toEqual(['Moins']);

    await user.click(getKey('3'));

    expect(getKey('Moins')).not.toHaveClass('is-armed');
    expect(getPressedOperators()).toEqual([]);
  });

  it('makes the four operators, and them alone, toggle buttons, none pressed at first', () => {
    renderKeyPad();
    const toggleKeys = screen
      .getAllByRole('button')
      .filter(key => key.hasAttribute('aria-pressed'));

    expect(toggleKeys.map(key => key.getAttribute('aria-label'))).toEqual(OPERATOR_NAMES);
    expect(getPressedOperators()).toEqual([]);
  });

  it('presses no operator once = computes, nor during an error', async () => {
    const { user } = renderKeyPad();

    for (const name of ['2', 'Plus', 'Égal']) {
      await user.click(getKey(name));
    }

    expect(getPressedOperators()).toEqual([]);

    for (const name of ['6', 'Diviser', '0', 'Égal', 'Plus']) {
      await user.click(getKey(name));
    }

    expect(getPressedOperators()).toEqual([]);
  });

  it('computes with the keys of every family', async () => {
    const { store, user } = renderKeyPad();

    for (const name of ['7', 'Plus', '5', 'Pourcentage', 'Égal']) {
      await user.click(getKey(name));
    }

    expect(selectDisplayValue(store.getState())).toBe('7.35');
  });

  it('types the decimal point with the comma key', async () => {
    const { store, user } = renderKeyPad();

    for (const name of ['1', 'Virgule', '5']) {
      await user.click(getKey(name));
    }

    expect(selectDisplayValue(store.getState())).toBe('1.5');
  });

  it.each([
    { equalsKeyName: 'the key of its label', equalsKey: '=' },
    { equalsKeyName: 'Enter', equalsKey: '{Enter}' }
  ])('presses the percent key with its label and = with $equalsKeyName', async ({ equalsKey }) => {
    const { store, user } = renderKeyPad();

    await user.keyboard(`7+5%${equalsKey}`);

    expect(selectDisplayValue(store.getState())).toBe('7.35');
  });

  it('does nothing on a % typed before any number', async () => {
    const { store, user } = renderKeyPad();

    await user.keyboard('%');

    expect(selectDisplayValue(store.getState())).toBe('0');
  });

  it('ignores a tenth digit', async () => {
    const { store, user } = renderKeyPad();

    await user.keyboard('1234567890');

    expect(selectDisplayValue(store.getState())).toBe('123456789');
  });
});
