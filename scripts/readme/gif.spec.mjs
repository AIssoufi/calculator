import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { encodeGif, maskUnchangedPixels, pickFramesAtRate, samplePixels } from './gif.mjs';

const RED = [255, 0, 0, 255];
const BLUE = [0, 0, 255, 255];

/** A frame of RGBA pixels, from the colors of its pixels in order. */
const rgbaFrame = colors => Uint8Array.from(colors.flat());

/** Counts the Graphic Control Extensions of a GIF: one per frame. */
const countFrames = bytes =>
  bytes.reduce(
    (count, byte, index) =>
      byte === 0x21 && bytes[index + 1] === 0xf9 && bytes[index + 2] === 0x04 ? count + 1 : count,
    0
  );

describe('pickFramesAtRate', () => {
  it('picks the frame shown at each tick', () => {
    assert.deepEqual(pickFramesAtRate({ times: [0, 30, 120], intervalMs: 50 }), [0, 1, 1]);
  });

  it('picks a frame taken exactly on a tick', () => {
    assert.deepEqual(pickFramesAtRate({ times: [0, 50, 100], intervalMs: 50 }), [0, 1, 2]);
  });

  it('repeats a frame through a pause of the film', () => {
    assert.deepEqual(pickFramesAtRate({ times: [0, 200], intervalMs: 50 }), [0, 0, 0, 0, 1]);
  });

  it('skips the frames between two ticks', () => {
    assert.deepEqual(pickFramesAtRate({ times: [0, 10, 20, 30, 40, 50], intervalMs: 50 }), [0, 5]);
  });

  it('counts the ticks from the first frame, at any time', () => {
    assert.deepEqual(pickFramesAtRate({ times: [1000, 1060, 1110], intervalMs: 50 }), [0, 0, 1]);
  });

  it('keeps a lone frame', () => {
    assert.deepEqual(pickFramesAtRate({ times: [42], intervalMs: 50 }), [0]);
  });

  it('picks nothing from no frame', () => {
    assert.deepEqual(pickFramesAtRate({ times: [], intervalMs: 50 }), []);
  });

  it('picks nothing for an interval that is not above 0', () => {
    for (const intervalMs of [0, -50, Number.NaN, Number.POSITIVE_INFINITY]) {
      assert.deepEqual(pickFramesAtRate({ times: [0, 100], intervalMs }), [], `${intervalMs}`);
    }
  });
});

describe('samplePixels', () => {
  const frames = [Uint8Array.of(1, 1), Uint8Array.of(2, 2), Uint8Array.of(3, 3)];

  it('takes every frame for a step of 1', () => {
    assert.deepEqual(samplePixels({ frames, step: 1 }), Uint8Array.of(1, 1, 2, 2, 3, 3));
  });

  it('takes every other frame for a step of 2, from the first', () => {
    assert.deepEqual(samplePixels({ frames, step: 2 }), Uint8Array.of(1, 1, 3, 3));
  });

  it('takes the first frame alone for a step longer than the film', () => {
    assert.deepEqual(samplePixels({ frames, step: 10 }), Uint8Array.of(1, 1));
  });

  it('takes every frame for a step below 1 or fractional', () => {
    assert.deepEqual(samplePixels({ frames, step: 0 }), Uint8Array.of(1, 1, 2, 2, 3, 3));
    assert.deepEqual(samplePixels({ frames, step: -2 }), Uint8Array.of(1, 1, 2, 2, 3, 3));
    assert.deepEqual(samplePixels({ frames, step: 1.9 }), Uint8Array.of(1, 1, 2, 2, 3, 3));
  });

  it('gives no pixel for no frame', () => {
    assert.deepEqual(samplePixels({ frames: [], step: 1 }), new Uint8Array(0));
  });
});

describe('maskUnchangedPixels', () => {
  it('makes the unchanged pixels transparent and keeps the others', () => {
    assert.deepEqual(
      maskUnchangedPixels({
        previous: Uint8Array.of(1, 2, 3),
        current: Uint8Array.of(1, 5, 3),
        transparentIndex: 255
      }),
      Uint8Array.of(255, 5, 255)
    );
  });

  it('makes a frame like the previous one fully transparent', () => {
    assert.deepEqual(
      maskUnchangedPixels({
        previous: Uint8Array.of(4, 4),
        current: Uint8Array.of(4, 4),
        transparentIndex: 9
      }),
      Uint8Array.of(9, 9)
    );
  });

  it('keeps every pixel when there is no previous frame', () => {
    assert.deepEqual(
      maskUnchangedPixels({
        previous: new Uint8Array(0),
        current: Uint8Array.of(0, 7),
        transparentIndex: 255
      }),
      Uint8Array.of(0, 7)
    );
  });
});

describe('encodeGif', () => {
  const frames = [rgbaFrame([RED, RED, BLUE, BLUE]), rgbaFrame([RED, BLUE, BLUE, BLUE])];
  const params = { width: 2, height: 2, frameMs: 50, paletteSize: 255, sampleStep: 1 };

  it('writes a GIF of the size of the frames that loops, one image per frame', () => {
    const bytes = encodeGif({ frames, ...params });
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    assert.equal(new TextDecoder().decode(bytes.subarray(0, 6)), 'GIF89a');
    assert.equal(view.getUint16(6, true), 2);
    assert.equal(view.getUint16(8, true), 2);
    assert.ok(new TextDecoder().decode(bytes).includes('NETSCAPE2.0'));
    assert.equal(countFrames(bytes), 2);
    assert.equal(bytes.at(-1), 0x3b);
  });

  it('writes a lone frame', () => {
    assert.equal(countFrames(encodeGif({ frames: frames.slice(0, 1), ...params })), 1);
  });

  it('refuses no frame', () => {
    assert.throws(() => encodeGif({ frames: [], ...params }), /at least one frame/);
  });

  it('refuses a frame of another size', () => {
    assert.throws(
      () => encodeGif({ frames: [...frames, rgbaFrame([RED, RED])], ...params }),
      /2 × 2 RGBA pixels/
    );
  });
});
