/**
 * The DP template: Figma "DevFest Warri / 07 I'm Attending (template 3)".
 *
 * The static artwork is a 2× export of the frame with the sample photo and name
 * removed (`public/template/badge@2x.png`). At render time we draw the attendee's
 * photo into the badge's rounded photo slot and their name beside it. One draw
 * function serves the live editor preview and the exported file, so what the
 * attendee sees is exactly what they download.
 *
 * All coordinates are Figma frame pixels (1080 × 1350).
 */

export const WIDTH = 1080;
export const HEIGHT = 1350;
export const BACKGROUND_URL = '/template/badge@2x.png';

export const INK = '#1E1E1E';
const SLOT_FILL = '#C3ECF6';
const PLACEHOLDER_INK = '#9AA0A6';

export const FONT = '"Google Sans Flex Variable", "Google Sans", system-ui, sans-serif';

/** Photo slot bounds (Figma node "Photo (drop image fill here)"). */
export const SLOT = { x: 210, y: 747, w: 224, h: 253 } as const;

/**
 * The slot's exact outline from Figma (rounded rect with elliptical corners),
 * in the coordinate space of its exported SVG, whose origin sits 2px up-left of the slot.
 */
const SLOT_PATH = new Path2D(
  'M40.1818 2H187.818C197.945 2 207.656 6.54352 214.817 14.631C221.977 22.7185 226 33.6875 226 45.125V211.875C226 223.312 221.977 234.281 214.817 242.369C207.656 250.456 197.945 255 187.818 255H40.1818C30.0554 255 20.3437 250.456 13.1832 242.369C6.02271 234.281 2 223.312 2 211.875V45.125C2 33.6875 6.02271 22.7185 13.1832 14.631C20.3437 6.54352 30.0554 2 40.1818 2Z',
);
const SLOT_PATH_ORIGIN = { x: SLOT.x - 2, y: SLOT.y - 2 };

/** Attendee name (Figma node "Tejiri"): Google Sans Flex Bold 68, tracking −2.04. */
const NAME = { x: 458, capTop: 803, maxWidth: 420, maxSize: 68, minSize: 36, tracking: -0.03 } as const;

/**
 * Photo placement relative to the slot. `zoom` ≥ 1 where 1 means the photo
 * just covers the slot; `x`/`y` are offsets in units of the slot's width/height.
 */
export interface PhotoTransform {
  zoom: number;
  x: number;
  y: number;
}

export const DEFAULT_TRANSFORM: PhotoTransform = { zoom: 1, x: 0, y: 0 };
export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export interface Photo {
  source: CanvasImageSource;
  width: number;
  height: number;
}

function coverScale(photo: Pick<Photo, 'width' | 'height'>) {
  return Math.max(SLOT.w / photo.width, SLOT.h / photo.height);
}

/** Keeps the photo covering the whole slot — no empty edges, ever. */
export function clampTransform(t: PhotoTransform, photo: Pick<Photo, 'width' | 'height'>): PhotoTransform {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, t.zoom));
  const s = coverScale(photo) * zoom;
  const maxX = (photo.width * s - SLOT.w) / 2 / SLOT.w;
  const maxY = (photo.height * s - SLOT.h) / 2 / SLOT.h;
  return {
    zoom,
    x: Math.min(maxX, Math.max(-maxX, t.x)),
    y: Math.min(maxY, Math.max(-maxY, t.y)),
  };
}

let background: HTMLImageElement | null = null;
let assetsReady: Promise<void> | null = null;

/** Loads the template artwork and fonts. Rejects if the artwork can't load. */
export function ensureAssets(): Promise<void> {
  assetsReady ??= Promise.all([
    new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        background = img;
        resolve();
      };
      img.onerror = () => reject(new Error('The DP template couldn’t load. Check your connection and try again.'));
      img.src = BACKGROUND_URL;
    }),
    document.fonts.load(`700 68px ${FONT}`).catch(() => undefined),
  ]).then(() => undefined);
  assetsReady.catch(() => {
    assetsReady = null; // allow a retry
  });
  return assetsReady;
}

export function drawTemplate(
  ctx: CanvasRenderingContext2D,
  photo: Photo | null,
  transform: PhotoTransform,
  name: string,
): void {
  ctx.save();
  if (background) {
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);
  } else {
    ctx.fillStyle = '#4285F4';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
  }
  drawPhoto(ctx, photo, transform);
  drawName(ctx, name);
  ctx.restore();
}

function drawPhoto(ctx: CanvasRenderingContext2D, photo: Photo | null, t: PhotoTransform) {
  ctx.save();
  ctx.translate(SLOT_PATH_ORIGIN.x, SLOT_PATH_ORIGIN.y);
  ctx.fillStyle = SLOT_FILL;
  ctx.fill(SLOT_PATH);
  ctx.save();
  ctx.clip(SLOT_PATH);
  ctx.translate(-SLOT_PATH_ORIGIN.x, -SLOT_PATH_ORIGIN.y);

  if (photo) {
    const c = clampTransform(t, photo);
    const s = coverScale(photo) * c.zoom;
    const dw = photo.width * s;
    const dh = photo.height * s;
    const cx = SLOT.x + SLOT.w / 2 + c.x * SLOT.w;
    const cy = SLOT.y + SLOT.h / 2 + c.y * SLOT.h;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo.source, cx - dw / 2, cy - dh / 2, dw, dh);
  } else {
    // Placeholder silhouette.
    const cx = SLOT.x + SLOT.w / 2;
    ctx.fillStyle = 'rgba(30,30,30,0.16)';
    ctx.beginPath();
    ctx.arc(cx, SLOT.y + SLOT.h * 0.4, SLOT.w * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, SLOT.y + SLOT.h * 1.02, SLOT.w * 0.4, SLOT.h * 0.34, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.restore();

  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.stroke(SLOT_PATH);
  ctx.restore();
}

function drawName(ctx: CanvasRenderingContext2D, raw: string) {
  const name = raw.trim();
  const text = name || 'Your name';
  const { size, lines } = fitName(ctx, text);

  // Centre the text block on the cap-height centre of Figma's 68px name, whatever size it ends up.
  const centre = NAME.capTop + capHeight(ctx, NAME.maxSize) / 2;
  const cap = capHeight(ctx, size);
  const lineHeight = size * 1.06;
  const firstBaseline = centre - ((lines.length - 1) * lineHeight) / 2 + cap / 2;

  ctx.font = `700 ${size}px ${FONT}`;
  setTracking(ctx, size * NAME.tracking);
  ctx.fillStyle = name ? INK : PLACEHOLDER_INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  lines.forEach((line, i) => ctx.fillText(line, NAME.x, firstBaseline + i * lineHeight));
  setTracking(ctx, 0);
}

function capHeight(ctx: CanvasRenderingContext2D, size: number) {
  ctx.font = `700 ${size}px ${FONT}`;
  return ctx.measureText('H').actualBoundingBoxAscent || size * 0.72;
}

function setTracking(ctx: CanvasRenderingContext2D, px: number) {
  // letterSpacing is missing in some older Safari versions; the name still renders, just untracked.
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

function measure(ctx: CanvasRenderingContext2D, text: string, size: number) {
  ctx.font = `700 ${size}px ${FONT}`;
  setTracking(ctx, size * NAME.tracking);
  return ctx.measureText(text).width;
}

/**
 * One line at 68→48px; otherwise two lines (split at a space) at 44→34px, which
 * still fits between "ATTENDEE" and the venue; otherwise one ellipsised line.
 */
function fitName(ctx: CanvasRenderingContext2D, text: string): { size: number; lines: string[] } {
  const max = NAME.maxWidth;
  for (let size = NAME.maxSize; size >= 48; size -= 2) {
    if (measure(ctx, text, size) <= max) return { size, lines: [text] };
  }
  const words = text.split(/\s+/);
  if (words.length > 1) {
    for (let size = 44; size >= 34; size -= 2) {
      // Pick the split point that best balances the two lines.
      let best: string[] | null = null;
      let bestWidth = Infinity;
      for (let i = 1; i < words.length; i++) {
        const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
        const widest = Math.max(...pair.map((l) => measure(ctx, l, size)));
        if (widest <= max && widest < bestWidth) {
          best = pair;
          bestWidth = widest;
        }
      }
      if (best) return { size, lines: best };
    }
  }
  const size = NAME.minSize;
  if (measure(ctx, text, size) <= max) return { size, lines: [text] };
  let line = text;
  while (line.length > 1 && measure(ctx, `${line}…`, size) > max) line = line.slice(0, -1);
  return { size, lines: [`${line.trimEnd()}…`] };
}

export async function renderToBlob(
  photo: Photo,
  transform: PhotoTransform,
  name: string,
  type: 'image/png' | 'image/jpeg' = 'image/png',
): Promise<Blob> {
  await ensureAssets();
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');
  drawTemplate(ctx, photo, transform, name);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the image.'))), type, 0.92);
  });
}
