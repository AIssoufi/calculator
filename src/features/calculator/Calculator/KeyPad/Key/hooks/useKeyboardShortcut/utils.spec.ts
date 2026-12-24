import { isShortcutPress } from './utils';

const KEYS = ['=', 'Enter'];

// Dispatches a keydown on the target, so the event gets it, and returns the event.
const pressOn = (target: EventTarget, init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', { bubbles: true, ...init });
  target.dispatchEvent(event);
  return event;
};

describe('isShortcutPress', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it.each(['=', 'Enter'])('is true for the %s key of the shortcut pressed on the page', key => {
    expect(isShortcutPress({ event: pressOn(document.body, { key }), keys: KEYS })).toBe(true);
  });

  it('is true with Shift, which types some symbols', () => {
    const event = pressOn(document.body, { key: '=', shiftKey: true });

    expect(isShortcutPress({ event, keys: KEYS })).toBe(true);
  });

  it.each(['=', 'Escape', 'a', 'Unidentified', ''])(
    'is false for the %j key when the shortcut has none',
    key => {
      expect(isShortcutPress({ event: pressOn(document.body, { key }), keys: ['+'] })).toBe(false);
    }
  );

  it('is false for any key when the shortcut has no keys', () => {
    expect(isShortcutPress({ event: pressOn(document.body, { key: '=' }), keys: [] })).toBe(false);
  });

  it.each(['ctrlKey', 'metaKey', 'altKey'])(
    'is false when %s is held, for a browser shortcut',
    modifier => {
      const event = pressOn(document.body, { key: '=', [modifier]: true });

      expect(isShortcutPress({ event, keys: KEYS })).toBe(false);
    }
  );

  it.each([
    ['a button', '<button type="button">7</button>', 'button'],
    ['a link', '<a href="https://example.com">site</a>', 'a'],
    ['the icon of a link', '<a href="https://example.com"><svg></svg></a>', 'svg']
  ])('is false for Enter on %s, which Enter activates', (_name, html, selector) => {
    document.body.innerHTML = html;
    const target = document.querySelector(selector);
    assert(target, 'the target is rendered');

    expect(isShortcutPress({ event: pressOn(target, { key: 'Enter' }), keys: KEYS })).toBe(false);
  });

  it('is true for another key of the shortcut on a focused button', () => {
    document.body.innerHTML = '<button type="button">7</button>';
    const button = document.querySelector('button');
    assert(button, 'the button is rendered');

    expect(isShortcutPress({ event: pressOn(button, { key: '=' }), keys: KEYS })).toBe(true);
  });

  it('is true for Enter on an element that Enter does not activate, such as a link without href', () => {
    document.body.innerHTML = '<a>text</a>';
    const link = document.querySelector('a');
    assert(link, 'the link is rendered');

    expect(isShortcutPress({ event: pressOn(link, { key: 'Enter' }), keys: KEYS })).toBe(true);
  });

  it('is true for Enter on an event that was never dispatched, so has no target', () => {
    const event = new KeyboardEvent('keydown', { key: 'Enter' });

    expect(isShortcutPress({ event, keys: KEYS })).toBe(true);
  });

  it.each([
    ['a search field', '<input type="search">', 'input'],
    ['a text field', '<input>', 'input'],
    ['a text area', '<textarea></textarea>', 'textarea'],
    ['a list', '<select><option>1</option></select>', 'select'],
    ['an editable element', '<div contenteditable="true"></div>', 'div'],
    ['an element inside an editable one', '<div contenteditable><b>1</b></div>', 'b'],
    ['an editable element without value', '<p contenteditable></p>', 'p']
  ])('is false for every key typed in %s, whose typing belongs to it', (_name, html, tag) => {
    document.body.innerHTML = html;
    const target = document.querySelector(tag);
    assert(target, 'the field is rendered');

    for (const key of KEYS) {
      expect(isShortcutPress({ event: pressOn(target, { key }), keys: KEYS })).toBe(false);
    }
  });

  it('is true for a key typed in an element that is not editable', () => {
    document.body.innerHTML = '<div contenteditable="false"><span>1</span></div>';
    const target = document.querySelector('span');
    assert(target, 'the element is rendered');

    expect(isShortcutPress({ event: pressOn(target, { key: '=' }), keys: KEYS })).toBe(true);
  });

  it('is false for every key while a dialog is open, wherever the focus is', () => {
    document.body.innerHTML = '<button>=</button><dialog open><button>Fermer</button></dialog>';
    const [pageButton, dialogButton] = document.querySelectorAll('button');

    for (const target of [pageButton, dialogButton, document.body]) {
      expect(isShortcutPress({ event: pressOn(target, { key: '=' }), keys: KEYS })).toBe(false);
    }
  });

  it('is false for every key while a menu is open, wherever the focus is', () => {
    document.body.innerHTML = `
      <button>=</button>
      <div role="menu"><a role="menuitem" href="/compte">Mon compte</a></div>
    `;
    const targets = [...document.querySelectorAll('button, a'), document.body];

    for (const target of targets) {
      expect(isShortcutPress({ event: pressOn(target, { key: '=' }), keys: KEYS })).toBe(false);
    }
  });

  it('is false for a press that another listener handled, such as one that closed a menu', () => {
    const event = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });

    event.preventDefault();

    expect(isShortcutPress({ event, keys: ['Escape'] })).toBe(false);
  });

  it.each([
    ['Escape', false],
    ['Backspace', true],
    ['=', true]
  ])('tells whether the auto-repeat of %s presses again: %s', (key, expected) => {
    const event = pressOn(document.body, { key, repeat: true });

    expect(isShortcutPress({ event, keys: [key] })).toBe(expected);
  });

  it('is true for the first press of Escape', () => {
    const event = pressOn(document.body, { key: 'Escape', repeat: false });

    expect(isShortcutPress({ event, keys: ['Escape', 'Backspace'] })).toBe(true);
  });

  it('is true again once the dialog is closed', () => {
    document.body.innerHTML = '<dialog><button>Fermer</button></dialog>';

    expect(isShortcutPress({ event: pressOn(document.body, { key: '=' }), keys: KEYS })).toBe(true);
  });
});
