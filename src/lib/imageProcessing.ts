/**
 * Client-side image processing for attachments (spec Section 8): resize
 * to a ~1500-1600px long side and re-encode to JPEG for a smaller
 * payload before base64-encoding for the Groq vision request.
 *
 * HEIC handling: browsers cannot decode or re-encode HEIC via
 * <canvas> — there's no built-in codec. Rather than silently produce
 * a broken image, this detects HEIC up front and throws a clear error
 * so the UI can tell the user to convert it (e.g. share-sheet "Save as
 * JPEG" on iOS) instead of attaching a file that would fail invisibly
 * once sent to Groq.
 */

const MAX_LONG_SIDE = 1600;
const JPEG_QUALITY = 0.82;

export class HeicNotSupportedError extends Error {
  constructor() {
    super(
      'HEIC/HEIF photos can\u2019t be processed in the browser. Please convert to JPEG first (on iPhone: Share \u2192 Save as JPEG, or change Camera settings to "Most Compatible").'
    );
    this.name = 'HeicNotSupportedError';
  }
}

function isLikelyHeic(file: File): boolean {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return (
    type === 'image/heic' ||
    type === 'image/heif' ||
    name.endsWith('.heic') ||
    name.endsWith('.heif')
  );
}

export interface ProcessedImage {
  dataUrl: string; // base64 JPEG data URI, ready for Groq's image_url block
  width: number;
  height: number;
}

export async function processImageForUpload(
  file: File
): Promise<ProcessedImage> {
  if (isLikelyHeic(file)) {
    throw new HeicNotSupportedError();
  }

  const bitmap = await loadBitmap(file);

  const { width, height } = fitWithinLongSide(
    bitmap.width,
    bitmap.height,
    MAX_LONG_SIDE
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not process this image (canvas unavailable).');
  }
  ctx.drawImage(bitmap, 0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);

  return { dataUrl, width, height };
}

function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  // createImageBitmap is faster and avoids a detached-DOM-node <img>,
  // but isn't universally available — fall back to a plain Image for
  // older/less-common browsers.
  if ('createImageBitmap' in window) {
    return createImageBitmap(file);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error('Could not read this image file.'));
    img.src = URL.createObjectURL(file);
  });
}

function fitWithinLongSide(
  width: number,
  height: number,
  maxLongSide: number
): { width: number; height: number } {
  const longSide = Math.max(width, height);
  if (longSide <= maxLongSide) {
    return { width, height }; // already small enough — don't upscale
  }
  const scale = maxLongSide / longSide;
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}
