import { useEffect, useRef, useState } from 'react';
import {
  clampTransform,
  drawTemplate,
  ensureAssets,
  HEIGHT,
  SLOT,
  WIDTH,
  type Photo,
  type PhotoTransform,
} from '../template';

interface Props {
  photo: Photo | null;
  transform: PhotoTransform;
  name: string;
  /** When provided, the canvas becomes the crop tool: drag, pinch, scroll and arrow keys. */
  onChange?: (t: PhotoTransform) => void;
  onInteract?: () => void;
  className?: string;
  label: string;
}

export function TemplateCanvas({ photo, transform, name, onChange, onInteract, className, label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [cssWidth, setCssWidth] = useState(0);
  const [assetsLoaded, setAssetsLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    void ensureAssets()
      .catch(() => undefined)
      .then(() => alive && setAssetsLoaded(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setCssWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cssWidth) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const scale = (cssWidth * dpr) / WIDTH;
    canvas.width = Math.round(WIDTH * scale);
    canvas.height = Math.round(HEIGHT * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawTemplate(ctx, photo, transform, name);
  }, [photo, transform, name, cssWidth, assetsLoaded]);

  // Gesture handling — pointer events cover mouse, touch and pen.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchDist = useRef(0);
  const latest = useRef(transform);
  latest.current = transform;

  const interactive = Boolean(onChange && photo);

  const emit = (next: PhotoTransform) => {
    if (!onChange || !photo) return;
    onChange(clampTransform(next, photo));
  };

  /** Converts CSS pixels on screen to template pixels. */
  const toTemplatePx = (px: number) => px * (WIDTH / (cssWidth || 1));

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) pinchDist.current = distance();
    onInteract?.();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!interactive || !prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const t = latest.current;

    if (pointers.current.size >= 2) {
      const d = distance();
      if (pinchDist.current > 0) emit({ ...t, zoom: t.zoom * (d / pinchDist.current) });
      pinchDist.current = d;
      return;
    }
    // Offsets are in slot units, so the photo tracks the finger 1:1 at any zoom.
    emit({
      ...t,
      x: t.x + toTemplatePx(e.clientX - prev.x) / SLOT.w,
      y: t.y + toTemplatePx(e.clientY - prev.y) / SLOT.h,
    });
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchDist.current = 0;
  };

  const distance = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  // Wheel needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !interactive) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      onInteract?.();
      const t = latest.current;
      emit({ ...t, zoom: t.zoom * Math.exp(-e.deltaY * 0.0018) });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!interactive) return;
    const t = latest.current;
    const step = e.shiftKey ? 0.08 : 0.02;
    const moves: Record<string, PhotoTransform> = {
      ArrowLeft: { ...t, x: t.x - step },
      ArrowRight: { ...t, x: t.x + step },
      ArrowUp: { ...t, y: t.y - step },
      ArrowDown: { ...t, y: t.y + step },
      '+': { ...t, zoom: t.zoom * 1.08 },
      '=': { ...t, zoom: t.zoom * 1.08 },
      '-': { ...t, zoom: t.zoom / 1.08 },
    };
    const next = moves[e.key];
    if (next) {
      e.preventDefault();
      onInteract?.();
      emit(next);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ aspectRatio: `${WIDTH} / ${HEIGHT}`, touchAction: interactive ? 'none' : undefined }}
      role="img"
      aria-label={label}
      tabIndex={interactive ? 0 : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    />
  );
}
