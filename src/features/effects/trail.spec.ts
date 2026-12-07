import { createFakeRuntime } from './testUtils';
import { playTrail } from './trail';

/** Identifier of the calculation of the row, quoted as a selector could not hold it. */
const ENTRY_ID = 'entry-"1"';

/** Boxes of the page in the tests, which jsdom does not lay out. */
const BOXES = Object.freeze({
  screen: { x: 100, y: 50, width: 400, height: 120 },
  result: { x: 120, y: 110, width: 360, height: 60 },
  row: { x: 600, y: 200, width: 340, height: 84 }
});

/** Builds a screen with its result, and a row of the history, each with its box. */
const createPage = ({ withRow = true, withScreen = true } = {}) => {
  const root = document.createElement('div');
  const place = (element: Element, box: (typeof BOXES)[keyof typeof BOXES]) => {
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect(box));
  };

  if (withScreen) {
    const screen = document.createElement('div');
    const result = document.createElement('div');
    screen.className = 'e-screen';
    result.className = 'e-screen__result';
    screen.append(result);
    place(screen, BOXES.screen);
    place(result, BOXES.result);
    root.append(screen);
  }

  if (withRow) {
    const other = document.createElement('li');
    const row = document.createElement('li');
    other.dataset.entryId = 'other';
    row.dataset.entryId = ENTRY_ID;
    place(row, BOXES.row);
    root.append(other, row);
  }

  return root;
};

describe('playTrail', () => {
  it('flies in amber from the screen to the new row after = (Envol)', () => {
    const runtime = createFakeRuntime();
    const { largeGap } = runtime.tokens.sizes;

    playTrail({ entryId: ENTRY_ID, direction: 'toHistory', runtime, root: createPage() });

    expect(runtime.fx.trail).toHaveBeenCalledWith({
      from: { x: 100 + 400 - largeGap, y: 50 + 120 / 2 },
      to: { x: 600 + largeGap, y: 200 + largeGap },
      color: runtime.tokens.colors.amber
    });
  });

  it('flies in cyan from a row back to the result after « Réutiliser »', () => {
    const runtime = createFakeRuntime();
    const { largeGap } = runtime.tokens.sizes;

    playTrail({ entryId: ENTRY_ID, direction: 'fromHistory', runtime, root: createPage() });

    expect(runtime.fx.trail).toHaveBeenCalledWith({
      from: { x: 600 + largeGap, y: 200 + largeGap },
      to: { x: 120 + 360 - largeGap, y: 110 + 60 / 2 },
      color: runtime.tokens.colors.cyan
    });
  });

  it('plays nothing while the row is not on the page, the history being closed', () => {
    const runtime = createFakeRuntime();

    playTrail({
      entryId: ENTRY_ID,
      direction: 'toHistory',
      runtime,
      root: createPage({ withRow: false })
    });
    playTrail({ entryId: 'missing', direction: 'fromHistory', runtime, root: createPage() });

    expect(runtime.fx.trail).not.toHaveBeenCalled();
  });

  it('plays nothing without the screen', () => {
    const runtime = createFakeRuntime();

    playTrail({
      entryId: ENTRY_ID,
      direction: 'toHistory',
      runtime,
      root: createPage({ withScreen: false })
    });

    expect(runtime.fx.trail).not.toHaveBeenCalled();
  });

  it('looks in the document by default', () => {
    const runtime = createFakeRuntime();
    const page = createPage();
    document.body.append(page);

    playTrail({ entryId: ENTRY_ID, direction: 'toHistory', runtime });

    expect(runtime.fx.trail).toHaveBeenCalledOnce();
    page.remove();
  });
});
