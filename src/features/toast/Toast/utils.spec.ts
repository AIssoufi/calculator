import { getFocusOrigin, getRegionClassName, getToastClassName, restoreFocus } from './utils';

describe('getRegionClassName', () => {
  it('keeps the region of a sheet apart from the region of the page', () => {
    expect(getRegionClassName(true)).toBe('toast-region');
    expect(getRegionClassName(false)).toBe('toast-region toast-region--page');
    expect(getRegionClassName()).toBe('toast-region toast-region--page');
  });
});

describe('getToastClassName', () => {
  it('marks a toast of failure only', () => {
    expect(getToastClassName(true)).toBe('e-toast e-toast--error');
    expect(getToastClassName(false)).toBe('e-toast');
    expect(getToastClassName()).toBe('e-toast');
  });
});

describe('getFocusOrigin', () => {
  const createRegion = () => {
    const region = document.createElement('div');
    region.append(document.createElement('button'));
    document.body.append(region);
    return region;
  };

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('gives the element outside the region that the focus came from', () => {
    const region = createRegion();
    const field = document.createElement('input');
    document.body.append(field);

    expect(getFocusOrigin({ previous: field, region })).toBe(field);
  });

  it('gives nothing for a focus that moved inside the region', () => {
    const region = createRegion();

    expect(getFocusOrigin({ previous: region.firstElementChild, region })).toBeNull();
  });

  it('gives nothing for a focus that came from nowhere, or from something not an element', () => {
    const region = createRegion();

    expect(getFocusOrigin({ previous: null, region })).toBeNull();
    expect(getFocusOrigin({ previous: window, region })).toBeNull();
    expect(getFocusOrigin()).toBeNull();
  });

  it('gives the element without a region', () => {
    const field = document.createElement('input');

    expect(getFocusOrigin({ previous: field })).toBe(field);
  });
});

describe('restoreFocus', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('gives the focus back to an element still on the page', () => {
    const field = document.createElement('input');
    document.body.append(field);

    restoreFocus(field);

    expect(field).toHaveFocus();
  });

  it('leaves the focus where it is for an element removed from the page, or for none', () => {
    const removed = document.createElement('input');
    const focusSpy = vi.spyOn(removed, 'focus');

    restoreFocus(removed);
    restoreFocus(null);
    restoreFocus();

    expect(focusSpy).not.toHaveBeenCalled();
  });
});
