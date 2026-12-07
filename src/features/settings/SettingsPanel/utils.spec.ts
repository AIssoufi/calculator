import { getFocusReturnTarget, scrollToChild } from './utils';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('getFocusReturnTarget', () => {
  it('gives the element that opened the panel, still in the page', () => {
    const button = document.body.appendChild(document.createElement('button'));

    expect(getFocusReturnTarget({ opener: button, ownerDocument: document })).toBe(button);
  });

  it('gives nothing once that element left the page', () => {
    const button = document.createElement('button');

    expect(getFocusReturnTarget({ opener: button, ownerDocument: document })).toBeNull();
  });

  it('gives nothing when the focus was on the page itself', () => {
    expect(getFocusReturnTarget({ opener: document.body, ownerDocument: document })).toBeNull();
  });

  it.each([null, undefined, 'button', {}])('gives nothing for the opener %j', opener => {
    expect(
      getFocusReturnTarget({ opener: opener as unknown as Element, ownerDocument: document })
    ).toBeNull();
  });

  it('gives nothing for an element that is not an HTML element, such as an SVG', () => {
    const svg = document.body.appendChild(
      document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    );

    expect(getFocusReturnTarget({ opener: svg, ownerDocument: document })).toBeNull();
  });
});

describe('scrollToChild', () => {
  /** Gives a container scrolled by `scrollTop`, and a child whose top stands at `childTop`. */
  const setup = ({ scrollTop, childTop }: { scrollTop: number; childTop: number }) => {
    const container = document.createElement('div');
    const child = container.appendChild(document.createElement('h3'));

    container.scrollTop = scrollTop;
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 16, y: 142, width: 812, height: 232 })
    );
    vi.spyOn(child, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ x: 16, y: childTop, width: 812, height: 14 })
    );

    return { container, child };
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('brings a child below the top up to it', () => {
    const { container, child } = setup({ scrollTop: 0, childTop: 284 });

    scrollToChild({ container, child });

    expect(container.scrollTop).toBe(142);
  });

  it('brings a child above the top, scrolled past, down to it', () => {
    const { container, child } = setup({ scrollTop: 200, childTop: 84 });

    scrollToChild({ container, child });

    expect(container.scrollTop).toBe(142);
  });

  it('leaves a child already at the top where it is', () => {
    const { container, child } = setup({ scrollTop: 142, childTop: 142 });

    scrollToChild({ container, child });

    expect(container.scrollTop).toBe(142);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY])('scrolls nothing for a top of %s', childTop => {
    const { container, child } = setup({ scrollTop: 10, childTop });

    scrollToChild({ container, child });

    expect(container.scrollTop).toBe(10);
  });
});
