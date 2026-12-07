import { canCopyText, getFocusAfterRemoval } from './utils';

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
