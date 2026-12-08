import { createTestEntry } from '../../testUtils';
import { canCopyText, getFocusAfterRemoval, getHeldRowId, listInOneGroup } from './utils';

/** Renders a history of rows, each with its button and its « Supprimer ». */
const renderRows = (count: number) => {
  const rows = Array.from(
    { length: count },
    (_value, index) =>
      `<li class="history-row"><button class="history-row__summary">${index}</button>` +
      `<button class="delete">Supprimer ${index}</button></li>`
  ).join('');
  document.body.innerHTML = `<div class="history"><input type="search"><ul>${rows}</ul></div>`;

  return [...document.querySelectorAll<HTMLElement>('.delete')];
};

describe('getFocusAfterRemoval', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('gives the button of the next row', () => {
    const [first] = renderRows(3);

    expect(getFocusAfterRemoval(first)).toHaveTextContent('1');
  });

  it('gives the button of the previous row for the last one', () => {
    const deleteButtons = renderRows(3);

    expect(getFocusAfterRemoval(deleteButtons[2])).toHaveTextContent('1');
  });

  it('gives the search field once no row is left', () => {
    const [only] = renderRows(1);

    expect(getFocusAfterRemoval(only)).toBe(document.querySelector('input'));
  });

  it('gives the heading of a history without a search field, which takes the focus', () => {
    document.body.innerHTML =
      '<div class="history">' +
      '<h2 class="history__title" tabindex="-1">Historique de la session</h2>' +
      '<ul><li class="history-row"><button class="delete">Supprimer</button></li></ul></div>';

    expect(getFocusAfterRemoval(document.querySelector('.delete'))).toBe(
      document.querySelector('h2')
    );
  });

  it('gives null once no row is left in a history whose heading takes no focus', () => {
    document.body.innerHTML =
      '<div class="history"><h2 class="history__title">Historique</h2>' +
      '<ul><li class="history-row"><button class="delete">Supprimer</button></li></ul></div>';

    expect(getFocusAfterRemoval(document.querySelector('.delete'))).toBeNull();
  });

  it('gives null outside a row of a history, or without element', () => {
    document.body.innerHTML = '<button>Seul</button>';

    expect(getFocusAfterRemoval(document.querySelector('button'))).toBeNull();
    expect(getFocusAfterRemoval(null)).toBeNull();
  });
});

describe('canCopyText', () => {
  it('is true with a clipboard that writes a text', () => {
    expect(canCopyText({ writeText: () => Promise.resolve() })).toBe(true);
  });

  it('is false without clipboard, as outside a secure context (R17)', () => {
    expect(canCopyText(undefined)).toBe(false);
    expect(canCopyText(null)).toBe(false);
    expect(canCopyText({})).toBe(false);
  });
});

describe('getHeldRowId', () => {
  /** Builds a list with a row whose actions show or not, and gives its button. */
  const createList = ({ areActionsShown = true } = {}) => {
    const list = document.createElement('div');
    list.innerHTML = `
      <div data-entry-id="focused">
        <button type="button">12 + 3</button>
        <div class="e-hist-item__actions" style="display: ${areActionsShown ? 'flex' : 'none'}"></div>
      </div>
    `;
    document.body.append(list);

    return { list, button: list.querySelector('button') };
  };

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('gives the row that holds the focus while its actions show', () => {
    const { list, button } = createList();

    expect(getHeldRowId({ list, focused: button })).toBe('focused');
  });

  it('holds no row whose actions are hidden', () => {
    const { list, button } = createList({ areActionsShown: false });

    expect(getHeldRowId({ list, focused: button })).toBeNull();
  });

  it('holds nothing for a focus outside a row, or outside the list', () => {
    const { list } = createList();
    const other = createList();

    expect(getHeldRowId({ list, focused: list })).toBeNull();
    expect(getHeldRowId({ list, focused: other.button })).toBeNull();
    expect(getHeldRowId({ list, focused: document.body })).toBeNull();
  });

  it('holds nothing without a focus, a list or any value', () => {
    const { list, button } = createList();

    expect(getHeldRowId({ list, focused: null })).toBeNull();
    expect(getHeldRowId({ focused: button })).toBeNull();
    expect(getHeldRowId({ list })).toBeNull();
    expect(getHeldRowId()).toBeNull();
  });
});

describe('listInOneGroup', () => {
  it('puts the calculations in one group without a heading, in their order', () => {
    const first = createTestEntry({ note: 'Premier' });
    const second = createTestEntry({ note: 'Second' });

    expect(listInOneGroup([first, second])).toEqual([
      { id: 'all', label: '', entries: [first, second] }
    ]);
  });

  it('gives no group for no calculation, or without a list', () => {
    expect(listInOneGroup([])).toEqual([]);
    expect(listInOneGroup()).toEqual([]);
  });
});
