import { render } from '@testing-library/react';

import indexHtml from '../../../index.html?raw';
import {
  LOGO_MARK_BARS,
  LOGO_MARK_BOX_SIZE,
  LOGO_MARK_TILE
} from '../../features/share/utils/constants';
import { LogoMark } from './LogoMark';

/** The page of the app, as the browser reads it, where the symbol of the sign sits. */
const page = new DOMParser().parseFromString(indexHtml, 'text/html');

/** The symbol of the sign in the page, which the component draws. */
const symbol = page.querySelector('div[hidden] > svg > symbol#logo-mark');

/** The shapes of the sign in the « Logo » section of the design system README, as written there. */
const README_SHAPES = [
  {
    tag: 'rect',
    attributes: {
      x: '1',
      y: '1',
      width: '62',
      height: '62',
      rx: '15',
      fill: '#05060d',
      stroke: '#262b4d',
      'stroke-width': '1',
      'vector-effect': 'non-scaling-stroke'
    }
  },
  {
    tag: 'rect',
    attributes: { x: '15', y: '22', width: '34', height: '7', rx: '3.5', fill: '#ffc83d' }
  },
  {
    tag: 'rect',
    attributes: { x: '15', y: '35', width: '34', height: '7', rx: '3.5', fill: '#ffc83d' }
  },
  { tag: 'circle', attributes: { cx: '49', cy: '17.5', r: '2.4', fill: '#2ef2ff' } },
  { tag: 'circle', attributes: { cx: '54.5', cy: '12', r: '1.5', fill: '#ff5ad4' } }
];

/** Reads every attribute of a shape of the parsed page, which has no window for jest-dom. */
const readAttributes = (element: Element) =>
  Object.fromEntries(Array.from(element.attributes).map(({ name, value }) => [name, value]));

describe('LogoMark', () => {
  it('renders without props, as a decorative SVG that takes no focus', () => {
    const { container } = render(<LogoMark />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveClass('e-logo-mark');
    expect(svg).toHaveAttribute('viewBox', '0 0 64 64');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it('draws the symbol logo-mark of the page', () => {
    const { container } = render(<LogoMark />);

    expect(container.querySelector('svg > use')).toHaveAttribute('href', '#logo-mark');
    expect(symbol?.getAttribute('viewBox')).toBe('0 0 64 64');
  });

  it('finds in the page the tile, the bars and the sparks of the README, in its order and colors', () => {
    const shapes = Array.from(symbol?.children ?? []);

    expect(shapes.map(shape => shape.tagName)).toEqual(README_SHAPES.map(({ tag }) => tag));
    expect(shapes.map(readAttributes)).toEqual(README_SHAPES.map(({ attributes }) => attributes));
  });

  it('finds in the page the tile and the bars that the share card draws on its canvas', () => {
    const rects = Array.from(symbol?.querySelectorAll('rect') ?? []);

    expect(symbol?.getAttribute('viewBox')).toBe(`0 0 ${LOGO_MARK_BOX_SIZE} ${LOGO_MARK_BOX_SIZE}`);
    expect(
      rects.map(rect => ({
        x: Number(rect.getAttribute('x')),
        y: Number(rect.getAttribute('y')),
        width: Number(rect.getAttribute('width')),
        height: Number(rect.getAttribute('height')),
        radius: Number(rect.getAttribute('rx'))
      }))
    ).toEqual([LOGO_MARK_TILE, ...LOGO_MARK_BARS]);
  });

  it('gives no text to assistive technologies, the name beside it naming the logo', () => {
    const { container } = render(<LogoMark />);

    expect(container).toHaveTextContent('');
    expect(container.querySelector('title')).toBeNull();
  });
});
