import { renderHook, waitFor } from '@testing-library/react';

import { createFakeContext, VAT_CONTENT } from '../../../../testUtils';
import type { ShareCardContent } from '../../../../utils/shareCard';
import { useShareCardCanvas } from './useShareCardCanvas';

/** Size of the card in the tests, which jsdom does not lay out, as in the Share mockup. */
const CARD_BOX = { x: 0, y: 0, width: 512, height: 200 };

/** A ResizeObserver whose callbacks the test calls, since jsdom has none. */
const createResizeObserverStub = () => {
  const callbacks: (() => void)[] = [];
  const observe = vi.fn();
  const disconnect = vi.fn();
  const ResizeObserverStub = vi.fn(function ResizeObserver(callback: () => void) {
    callbacks.push(callback);

    return { observe, disconnect, unobserve: vi.fn() };
  });

  return { ResizeObserverStub, callbacks, observe, disconnect };
};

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

/** Runs the hook on a new canvas, with the content of the Share mockup by default. */
const renderCanvasHook = (content: ShareCardContent | undefined = VAT_CONTENT) => {
  const canvas = document.createElement('canvas');
  const canvasRef = { current: canvas };
  const rendered = renderHook(
    (props: { content?: ShareCardContent }) =>
      useShareCardCanvas({ canvasRef, content: props.content }),
    { initialProps: { content } }
  );

  return { ...rendered, canvas };
};

describe('useShareCardCanvas', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('draws the card at the density of the screen, once its fonts are loaded', async () => {
    const { texts, scales } = drawWithFakeContext();

    vi.stubGlobal('devicePixelRatio', 2);
    const { canvas } = renderCanvasHook();

    await waitFor(() => expect(texts.map(({ text }) => text)).toContain('150'));
    expect([canvas.width, canvas.height]).toEqual([1024, 400]);
    expect(scales[0]).toEqual([2, 2]);
  });

  it('draws at one pixel per CSS pixel where the screen gives no density', async () => {
    const { scales } = drawWithFakeContext();

    vi.stubGlobal('devicePixelRatio', 0);
    const { canvas } = renderCanvasHook();

    await waitFor(() => expect(scales[0]).toEqual([1, 1]));
    expect([canvas.width, canvas.height]).toEqual([512, 200]);
  });

  it('draws again when its content changes', async () => {
    const { texts } = drawWithFakeContext();
    const { rerender } = renderCanvasHook();

    await waitFor(() => expect(texts.map(({ text }) => text)).toContain(VAT_CONTENT.note));
    rerender({ content: { ...VAT_CONTENT, note: 'Loyer' } });

    await waitFor(() => expect(texts.map(({ text }) => text)).toContain('Loyer'));
  });

  it('draws again when the card changes width, and stops watching it once removed', async () => {
    const { texts } = drawWithFakeContext();
    const { ResizeObserverStub, callbacks, observe, disconnect } = createResizeObserverStub();

    vi.stubGlobal('ResizeObserver', ResizeObserverStub);
    const { unmount } = renderCanvasHook();

    await waitFor(() => expect(observe).toHaveBeenCalled());
    const drawnCount = texts.length;

    callbacks[0]();

    expect(texts.length).toBeGreaterThan(drawnCount);

    unmount();

    expect(disconnect).toHaveBeenCalled();
  });

  it('draws nothing once removed before its fonts are loaded', async () => {
    const { texts } = drawWithFakeContext();
    const { unmount } = renderCanvasHook();

    unmount();
    await Promise.resolve();
    await Promise.resolve();

    expect(texts).toEqual([]);
  });

  it('draws the name of the app alone without content', async () => {
    const { texts } = drawWithFakeContext();

    // Without content, as undefined would take the default content of renderCanvasHook.
    renderHook(() =>
      useShareCardCanvas({ canvasRef: { current: document.createElement('canvas') } })
    );

    await waitFor(() => expect(texts.map(({ text }) => text)).toContain('Calculatrice'));
    expect(texts.map(({ text }) => text)).not.toContain(VAT_CONTENT.result);
  });

  it('stays blank where the browser gives no context to draw on, as jsdom', () => {
    expect(() => renderCanvasHook()).not.toThrow();
  });
});
