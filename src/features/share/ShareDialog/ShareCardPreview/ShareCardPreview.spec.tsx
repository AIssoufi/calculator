import { render, screen, waitFor } from '@testing-library/react';

import { createFakeContext, VAT_CONTENT } from '../../testUtils';
import { ShareCardPreview } from './ShareCardPreview';

/** Size of the card in the tests, which jsdom does not lay out, as in the Share mockup. */
const CARD_BOX = { x: 0, y: 0, width: 512, height: 200 };

/** Makes the canvases draw with a fake context, at the size of the card. */
const drawWithFakeContext = () => {
  const fake = createFakeContext();

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    fake.context as unknown as ReturnType<HTMLCanvasElement['getContext']>
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect(CARD_BOX)
  );

  return fake;
};

describe('ShareCardPreview', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows the card as an image named after its label, its canvas hidden', () => {
    const { container } = render(
      <ShareCardPreview content={VAT_CONTENT} label="1 250 × 12 % = 150" />
    );

    expect(screen.getByRole('img', { name: '1 250 × 12 % = 150' })).toBeVisible();
    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });

  it('draws the card on its canvas, through useShareCardCanvas', async () => {
    const { texts } = drawWithFakeContext();

    render(<ShareCardPreview content={VAT_CONTENT} label="150" />);

    await waitFor(() => expect(texts.map(({ text }) => text)).toContain(VAT_CONTENT.result));
  });

  it('draws an empty card without content', async () => {
    const { texts } = drawWithFakeContext();

    render(<ShareCardPreview />);

    await waitFor(() => expect(texts.map(({ text }) => text)).toContain('Calculatrice'));
    expect(screen.getByRole('img')).not.toHaveAccessibleName();
  });

  it('stays blank where the browser gives no context to draw on, as jsdom', () => {
    expect(() => render(<ShareCardPreview content={VAT_CONTENT} />)).not.toThrow();
  });
});
