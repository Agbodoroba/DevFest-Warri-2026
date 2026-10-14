import type { Photo } from './template';

export const MAX_FILE_MB = 20;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
/** Large photos are downscaled on load — keeps memory and render time low on phones. */
const MAX_EDGE = 2048;
/** Below this the photo will look soft in the 1080px export. */
const LOW_RES_EDGE = 500;

export class PhotoError extends Error {}

export interface LoadedPhoto extends Photo {
  source: HTMLCanvasElement;
  lowRes: boolean;
}

export async function loadPhoto(file: File): Promise<LoadedPhoto> {
  if (file.type && !ACCEPTED.includes(file.type)) {
    throw new PhotoError('That file isn’t a photo. Choose a JPG, PNG or WebP image.');
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new PhotoError(`That photo is ${(file.size / 1024 / 1024).toFixed(0)} MB. Choose one under ${MAX_FILE_MB} MB.`);
  }

  let bitmap: ImageBitmap | HTMLImageElement;
  try {
    bitmap = await decode(file);
  } catch {
    throw new PhotoError(
      'We couldn’t open that photo. Try a JPG or PNG — on iPhone, HEIC photos sometimes fail; a screenshot of the photo works too.',
    );
  }

  const w = bitmap.width;
  const h = bitmap.height;
  if (!w || !h) throw new PhotoError('That photo appears to be empty. Choose another one.');

  return fromSource(bitmap, w, h);
}

/** Restores a photo saved in session storage. */
export async function loadPhotoFromDataUrl(dataUrl: string): Promise<LoadedPhoto> {
  const img = new Image();
  img.src = dataUrl;
  await img.decode();
  return fromSource(img, img.naturalWidth, img.naturalHeight);
}

function fromSource(src: CanvasImageSource, w: number, h: number): LoadedPhoto {
  const scale = Math.min(1, MAX_EDGE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new PhotoError('Your browser couldn’t process the photo. Try another browser.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
  if ('close' in src && typeof src.close === 'function') src.close();

  return {
    source: canvas,
    width: canvas.width,
    height: canvas.height,
    lowRes: Math.min(w, h) < LOW_RES_EDGE,
  };
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // Fall through to <img>, which handles a few formats createImageBitmap rejects.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}
