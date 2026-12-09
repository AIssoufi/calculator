import { getFocusReturnTarget } from './focusReturn';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('getFocusReturnTarget', () => {
  it('gives the element that opened the dialog, still in the page', () => {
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
