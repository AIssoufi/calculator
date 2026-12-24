import type { ShortcutPress } from './types';
import {
  getOpenDialog,
  hasSelectedText,
  isApplePlatform,
  isDialogOpen,
  isEditableTarget,
  isInHistoryPanel,
  isRepeatedEscape,
  matchPageShortcut
} from './utils';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('isEditableTarget', () => {
  it.each([
    ['a text field', '<input id="target">'],
    ['a search field', '<input id="target" type="search">'],
    ['a text area', '<textarea id="target"></textarea>'],
    ['a select', '<select id="target"></select>'],
    ['an editable element', '<div id="target" contenteditable></div>'],
    ['an element inside an editable one', '<div contenteditable="true"><b id="target">x</b></div>']
  ])('tells that %s is editable', (_name, html) => {
    document.body.innerHTML = html;

    expect(isEditableTarget(document.getElementById('target'))).toBe(true);
  });

  it.each([
    ['a button', '<button id="target">7</button>'],
    ['an element made not editable', '<div id="target" contenteditable="false"></div>'],
    ['the body', '']
  ])('tells that %s is not', (_name, html) => {
    document.body.innerHTML = html;

    expect(isEditableTarget(document.getElementById('target') ?? document.body)).toBe(false);
  });

  it.each([null, undefined, window, 'input', 42])('tells that %s is not an element', target => {
    expect(isEditableTarget(target)).toBe(false);
  });
});

describe('isInHistoryPanel', () => {
  it.each([
    ['the panel', '<aside id="target" class="history-panel"></aside>'],
    [
      'a row of the panel',
      '<aside class="history-panel"><ul><li><button id="target">150</button></li></ul></aside>'
    ]
  ])('tells that %s is in it', (_name, html) => {
    document.body.innerHTML = html;

    expect(isInHistoryPanel(document.getElementById('target'))).toBe(true);
  });

  it.each([
    [
      'a key of the calculator',
      '<aside class="history-panel"></aside><button id="target">7</button>'
    ],
    [
      'a row of the sheet',
      '<dialog class="history-sheet" open><button id="target">150</button></dialog>'
    ],
    ['the body', '']
  ])('tells that %s is not', (_name, html) => {
    document.body.innerHTML = html;

    expect(isInHistoryPanel(document.getElementById('target') ?? document.body)).toBe(false);
  });

  it.each([null, undefined, window, 'history-panel', 42])(
    'tells that %s is not an element',
    element => {
      expect(isInHistoryPanel(element)).toBe(false);
    }
  );
});

describe('getOpenDialog', () => {
  it('finds no dialog in an empty page', () => {
    expect(getOpenDialog()).toBe('none');
    expect(isDialogOpen()).toBe(false);
  });

  it('ignores a closed dialog', () => {
    document.body.innerHTML = '<dialog class="history-sheet"></dialog><dialog></dialog>';

    expect(getOpenDialog()).toBe('none');
  });

  it('finds the sheet of the history alone', () => {
    document.body.innerHTML = '<dialog class="e-sheet history-sheet" open></dialog>';

    expect(getOpenDialog()).toBe('historySheet');
    expect(isDialogOpen()).toBe(true);
  });

  it('finds another dialog', () => {
    document.body.innerHTML = '<dialog class="e-modal e-share" open></dialog>';

    expect(getOpenDialog()).toBe('other');
  });

  it('finds another dialog above the sheet of the history', () => {
    document.body.innerHTML = `
      <dialog class="history-sheet" open></dialog>
      <dialog class="e-share" open></dialog>
    `;

    expect(getOpenDialog()).toBe('other');
  });

  it('counts an open menu as another dialog', () => {
    document.body.innerHTML = '<div role="menu"></div>';

    expect(getOpenDialog()).toBe('other');
    expect(isDialogOpen()).toBe(true);
  });

  it('counts a menu open in the sheet of the history as another dialog', () => {
    document.body.innerHTML = '<dialog class="history-sheet" open><div role="menu"></div></dialog>';

    expect(getOpenDialog()).toBe('other');
  });

  it('ignores the button of a closed menu', () => {
    document.body.innerHTML = '<button aria-haspopup="menu" aria-expanded="false">A</button>';

    expect(getOpenDialog()).toBe('none');
  });

  it('looks only inside the root given', () => {
    document.body.innerHTML = `
      <dialog open></dialog>
      <div role="menu"></div>
      <section id="root"></section>
    `;

    expect(getOpenDialog(document.getElementById('root')!)).toBe('none');
  });
});

describe('isRepeatedEscape', () => {
  it.each<[string, ShortcutPress, boolean]>([
    ['the repeat of a held Escape', { key: 'Escape', repeat: true }, true],
    ['the first press of Escape', { key: 'Escape', repeat: false }, false],
    ['an Escape that says nothing of its repeat', { key: 'Escape' }, false],
    ['the repeat of another key', { key: 'Backspace', repeat: true }, false],
    ['the repeat of a key without a name', { key: '', repeat: true }, false]
  ])('tells %s', (_name, press, expected) => {
    expect(isRepeatedEscape(press)).toBe(expected);
  });
});

describe('hasSelectedText', () => {
  it.each([
    ['a selection of text', { toString: () => '150' }, true],
    ['a selection of a single space', { toString: () => ' ' }, true],
    ['a collapsed selection', { toString: () => '' }, false],
    ['no selection', null, false]
  ])('tells %s', (_name, selection, expected) => {
    expect(hasSelectedText(selection)).toBe(expected);
  });

  it('reads the selection of the document', () => {
    document.body.innerHTML = '<p id="text">1 250,75</p>';
    const range = document.createRange();

    range.selectNodeContents(document.getElementById('text')!);
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(range);

    expect(hasSelectedText(document.getSelection())).toBe(true);

    document.getSelection()?.removeAllRanges();

    expect(hasSelectedText(document.getSelection())).toBe(false);
  });
});

describe('isApplePlatform', () => {
  it.each(['MacIntel', 'MacPPC', 'iPhone', 'iPad', 'iPod touch'])('knows %s', platform => {
    expect(isApplePlatform(platform)).toBe(true);
  });

  it.each(['Win32', 'Linux x86_64', 'Linux armv8l', '', 'macOS-like', null, undefined, 7])(
    'tells that %s uses Ctrl',
    platform => {
      expect(isApplePlatform(platform)).toBe(false);
    }
  );
});

describe('matchPageShortcut', () => {
  describe('H', () => {
    it.each(['h', 'H'])('opens or closes the history with %s', key => {
      expect(matchPageShortcut({ press: { key } })).toBe('toggleHistory');
    });

    it('accepts Shift, which writes a capital H', () => {
      expect(matchPageShortcut({ press: { key: 'H', shiftKey: true } })).toBe('toggleHistory');
    });

    it.each<[string, ShortcutPress]>([
      ['Ctrl', { key: 'h', ctrlKey: true }],
      ['⌘', { key: 'h', metaKey: true }],
      ['Alt', { key: 'h', altKey: true }]
    ])('leaves H with %s to the browser', (_name, press) => {
      expect(matchPageShortcut({ press })).toBeNull();
      expect(matchPageShortcut({ press, isApple: true })).toBeNull();
    });

    it('closes the sheet of the history', () => {
      expect(matchPageShortcut({ press: { key: 'h' }, openDialog: 'historySheet' })).toBe(
        'toggleHistory'
      );
    });

    it('does nothing while another dialog is open', () => {
      expect(matchPageShortcut({ press: { key: 'h' }, openDialog: 'other' })).toBeNull();
    });

    it('ignores selected text, which H does not touch', () => {
      expect(matchPageShortcut({ press: { key: 'h' }, hasSelection: true })).toBe('toggleHistory');
    });
  });

  describe('Ctrl C and ⌘C', () => {
    it.each(['c', 'C'])('copies the result with Ctrl and %s elsewhere than on a Mac', key => {
      expect(matchPageShortcut({ press: { key, ctrlKey: true } })).toBe('copyResult');
    });

    it.each(['c', 'C'])('copies the result with ⌘ and %s on a Mac', key => {
      expect(matchPageShortcut({ press: { key, metaKey: true }, isApple: true })).toBe(
        'copyResult'
      );
    });

    it('leaves Ctrl C to the system on a Mac, where it is no copy', () => {
      expect(matchPageShortcut({ press: { key: 'c', ctrlKey: true }, isApple: true })).toBeNull();
    });

    it('leaves the Windows key and C to the system elsewhere', () => {
      expect(matchPageShortcut({ press: { key: 'c', metaKey: true } })).toBeNull();
    });

    it.each<[string, ShortcutPress]>([
      ['Shift, which opens the tools of Chrome', { key: 'C', ctrlKey: true, shiftKey: true }],
      ['Alt', { key: 'c', ctrlKey: true, altKey: true }],
      ['both Ctrl and ⌘', { key: 'c', ctrlKey: true, metaKey: true }]
    ])('leaves the command key with %s to the browser', (_name, press) => {
      expect(matchPageShortcut({ press })).toBeNull();
      expect(matchPageShortcut({ press: { ...press }, isApple: true })).toBeNull();
    });

    it('leaves C alone, which is no shortcut', () => {
      expect(matchPageShortcut({ press: { key: 'c' } })).toBeNull();
    });

    it('leaves the copy of selected text to the browser', () => {
      expect(matchPageShortcut({ press: { key: 'c', ctrlKey: true }, hasSelection: true })).toBe(
        null
      );
    });

    it.each(['historySheet', 'other'] as const)(
      'copies nothing while a dialog is open, here %s',
      openDialog => {
        expect(matchPageShortcut({ press: { key: 'c', ctrlKey: true }, openDialog })).toBeNull();
      }
    );
  });

  describe('?', () => {
    it('shows the list of the shortcuts', () => {
      expect(matchPageShortcut({ press: { key: '?' } })).toBe('showShortcuts');
      expect(matchPageShortcut({ press: { key: '?' }, isApple: true })).toBe('showShortcuts');
    });

    it('accepts Shift, which types ? on most layouts', () => {
      expect(matchPageShortcut({ press: { key: '?', shiftKey: true } })).toBe('showShortcuts');
    });

    it.each<[string, ShortcutPress]>([
      ['Ctrl', { key: '?', ctrlKey: true, shiftKey: true }],
      ['⌘', { key: '?', metaKey: true, shiftKey: true }],
      ['Alt', { key: '?', altKey: true }]
    ])('leaves ? with %s to the browser', (_name, press) => {
      expect(matchPageShortcut({ press })).toBeNull();
      expect(matchPageShortcut({ press, isApple: true })).toBeNull();
    });

    it.each(['historySheet', 'other'] as const)(
      'does nothing while a dialog is open, here %s',
      openDialog => {
        expect(matchPageShortcut({ press: { key: '?' }, openDialog })).toBeNull();
      }
    );

    it('ignores selected text, which ? does not touch', () => {
      expect(matchPageShortcut({ press: { key: '?' }, hasSelection: true })).toBe('showShortcuts');
    });

    it.each(['/', ',', '¿', '??'])('leaves %j alone, which is no shortcut of the page', key => {
      expect(matchPageShortcut({ press: { key, shiftKey: true } })).toBeNull();
    });
  });

  describe('every shortcut', () => {
    it.each<ShortcutPress>([
      { key: 'h' },
      { key: '?' },
      { key: 'c', ctrlKey: true },
      { key: 'c', metaKey: true }
    ])('is ignored in a field: %j', press => {
      expect(matchPageShortcut({ press, isInField: true })).toBeNull();
      expect(matchPageShortcut({ press, isInField: true, isApple: true })).toBeNull();
    });

    it.each<ShortcutPress>([
      { key: 'h', repeat: true },
      { key: '?', shiftKey: true, repeat: true },
      { key: 'c', ctrlKey: true, repeat: true }
    ])('repeats nothing while its key is held down: %j', press => {
      expect(matchPageShortcut({ press })).toBeNull();
    });

    it('waits for an input method that composes a character', () => {
      expect(matchPageShortcut({ press: { key: 'h', isComposing: true } })).toBeNull();
      expect(matchPageShortcut({ press: { key: '?', isComposing: true } })).toBeNull();
    });

    it.each(['7', '+', 'Enter', 'Escape', 'Backspace', 'j', ' ', ''])(
      'asks for nothing on %j',
      key => {
        expect(matchPageShortcut({ press: { key } })).toBeNull();
        expect(matchPageShortcut({ press: { key, ctrlKey: true } })).toBeNull();
      }
    );

    it.each([null, undefined, {}, { key: 72 }])('reads %j as no press', press => {
      expect(matchPageShortcut({ press: press as unknown as ShortcutPress })).toBeNull();
    });
  });
});
