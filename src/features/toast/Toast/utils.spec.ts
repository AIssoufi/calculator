import { getFocusOrigin, getRegionClassName, getToastClassName, isInsideRegion } from './utils';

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

describe('isInsideRegion', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('tells a move inside the region from a move to or from outside it', () => {
    const region = document.createElement('div');
    const button = document.createElement('button');
    const outside = document.createElement('input');
    region.append(button);
    document.body.append(region, outside);

    expect(isInsideRegion({ target: button, region })).toBe(true);
    expect(isInsideRegion({ target: outside, region })).toBe(false);
  });

  it('reads a move from nowhere, or without a region, as outside', () => {
    const region = document.createElement('div');

    expect(isInsideRegion({ target: null, region })).toBe(false);
    expect(isInsideRegion({ target: window, region })).toBe(false);
    expect(isInsideRegion({ target: region })).toBe(false);
    expect(isInsideRegion()).toBe(false);
  });
});
