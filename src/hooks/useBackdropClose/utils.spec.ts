import { isBackdropPoint } from './utils';

describe('isBackdropPoint', () => {
  const dialog = document.createElement('dialog');
  const content = document.createElement('p');

  beforeEach(() => {
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 80, y: 54, width: 560, height: 532 })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('tells a press on the dialog outside its box, on the backdrop', () => {
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 20, clientY: 300 })).toBe(true);
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 300, clientY: 600 })).toBe(true);
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 79, clientY: 54 })).toBe(true);
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 641, clientY: 586 })).toBe(true);
  });

  it('keeps a press inside the box, on its edges included', () => {
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 300, clientY: 300 })).toBe(false);
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 80, clientY: 54 })).toBe(false);
    expect(isBackdropPoint({ dialog, target: dialog, clientX: 640, clientY: 586 })).toBe(false);
  });

  it('keeps a press on the content of the dialog, or on nothing', () => {
    expect(isBackdropPoint({ dialog, target: content, clientX: 20, clientY: 300 })).toBe(false);
    expect(isBackdropPoint({ dialog, target: null, clientX: 20, clientY: 300 })).toBe(false);
  });

  it.each([
    [NaN, 300],
    [20, NaN],
    [Infinity, 300],
    [20, -Infinity]
  ])('keeps a press at a place that is not a number: %s, %s', (clientX, clientY) => {
    expect(isBackdropPoint({ dialog, target: dialog, clientX, clientY })).toBe(false);
  });
});
