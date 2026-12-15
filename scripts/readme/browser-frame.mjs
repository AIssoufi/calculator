/**
 * @typedef {object} FramedPicture
 * @property {string} data The picture in base64: a PNG file, or its RGBA pixels.
 * @property {number} width Its width, in pixels.
 * @property {number} height Its height, in pixels.
 */

/**
 * Draws a capture inside the frame of the Features table: the background of the app around a
 * rounded line, as on the images of the designer. It runs in the browser, through
 * `page.evaluate`, which hands it its parameters: it imports nothing and reads no variable of its
 * module.
 *
 * @param {object} params
 * @param {string} params.url The capture, as a `data:` URL.
 * @param {import('./utils.mjs').Box | null} params.crop The part of the capture to frame, in
 *   pixels, or `null` for all of it.
 * @param {typeof import('./constants.mjs').FRAME} params.frame The frame.
 * @param {'png' | 'rgba'} params.format What to return: a PNG file, or the pixels for a GIF.
 * @returns {Promise<FramedPicture>} The framed picture.
 */
export const drawFramedPicture = async ({ url, crop, frame, format }) => {
  const image = new Image();

  image.src = url;
  await image.decode();

  const part = crop ?? { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
  const width = part.width + 2 * frame.paddingPx;
  const height = part.height + 2 * frame.paddingPx;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const traceFrame = () => {
    context.beginPath();
    context.roundRect(frame.paddingPx, frame.paddingPx, part.width, part.height, frame.radiusPx);
  };

  canvas.width = width;
  canvas.height = height;
  context.fillStyle = frame.background;
  context.fillRect(0, 0, width, height);
  context.save();
  traceFrame();
  context.clip();
  context.drawImage(
    image,
    part.x,
    part.y,
    part.width,
    part.height,
    frame.paddingPx,
    frame.paddingPx,
    part.width,
    part.height
  );
  context.restore();
  traceFrame();
  context.lineWidth = frame.lineWidthPx;
  context.strokeStyle = frame.line;
  context.stroke();

  if (format === 'png') {
    return { data: canvas.toDataURL('image/png').split(',')[1], width, height };
  }

  const pixels = context.getImageData(0, 0, width, height).data;
  // `String.fromCharCode` takes its bytes as arguments, so they go by chunks that the stack holds.
  const chunkBytes = 0x8000;
  let binary = '';

  for (let offset = 0; offset < pixels.length; offset += chunkBytes) {
    binary += String.fromCharCode(...pixels.subarray(offset, offset + chunkBytes));
  }

  return { data: btoa(binary), width, height };
};
