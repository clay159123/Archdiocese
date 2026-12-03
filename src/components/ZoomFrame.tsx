import { useEffect, useRef, useState, type ReactNode } from 'react';

// A frame for a drawing that can be zoomed and panned: buttons, the mouse wheel, dragging, and pinching on a
// touch screen; and a button to open it full screen.

const MIN = 1;
const MAX = 8;

interface View {
  k: number;
  x: number;
  y: number;
}

function clampView(v: View, w: number, h: number): View {
  const k = Math.min(MAX, Math.max(MIN, v.k));
  // Keep the drawing covering the frame: no panning past its edges.
  const x = Math.min(0, Math.max(w - w * k, v.x));
  const y = Math.min(0, Math.max(h - h * k, v.y));
  return { k, x, y };
}

function Zoomable({ children, tall, extra }: { children: ReactNode; tall?: boolean; extra?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ k: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const last = useRef<{ x: number; y: number; dist: number } | null>(null);

  /** Zooms by a factor about a point in the frame (by default its center). */
  const zoomAt = (factor: number, px?: number, py?: number) => {
    const el = box.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const cx = px ?? w / 2;
    const cy = py ?? h / 2;
    setView((v) => {
      const k = Math.min(MAX, Math.max(MIN, v.k * factor));
      const f = k / v.k;
      return clampView({ k, x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f }, w, h);
    });
  };

  // The wheel listener must not be passive, so that zooming does not also scroll the page.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const centroid = () => {
    const ps = [...pointers.current.values()];
    const x = ps.reduce((s, p) => s + p.x, 0) / ps.length;
    const y = ps.reduce((s, p) => s + p.y, 0) / ps.length;
    const dist = ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0;
    return { x, y, dist };
  };

  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    const r = box.current!.getBoundingClientRect();
    pointers.current.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    last.current = centroid();
  };
  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !box.current) return;
    const r = box.current.getBoundingClientRect();
    pointers.current.set(e.pointerId, { x: e.clientX - r.left, y: e.clientY - r.top });
    const c = centroid();
    const prev = last.current;
    if (prev) {
      const w = box.current.clientWidth;
      const h = box.current.clientHeight;
      setView((v) => {
        let next = { ...v, x: v.x + c.x - prev.x, y: v.y + c.y - prev.y };
        if (c.dist && prev.dist) {
          const k = Math.min(MAX, Math.max(MIN, next.k * (c.dist / prev.dist)));
          const f = k / next.k;
          next = { k, x: c.x - (c.x - next.x) * f, y: c.y - (c.y - next.y) * f };
        }
        return clampView(next, w, h);
      });
    }
    last.current = c;
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    last.current = pointers.current.size ? centroid() : null;
  };

  return (
    <div className={`zoom-frame ${tall ? 'zoom-tall' : ''}`}>
      <div
        ref={box}
        className={`zoom-box ${view.k > 1 ? 'zoomed' : ''}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onDoubleClick={(e) => {
          const r = box.current!.getBoundingClientRect();
          zoomAt(2, e.clientX - r.left, e.clientY - r.top);
        }}
      >
        <div className="zoom-content" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          {children}
        </div>
      </div>
      <div className="zoom-controls">
        <button type="button" onClick={() => zoomAt(1.5)} title="Zoom in" aria-label="Zoom in">+</button>
        <button type="button" onClick={() => zoomAt(1 / 1.5)} title="Zoom out" aria-label="Zoom out" disabled={view.k <= 1}>−</button>
        <button type="button" onClick={() => setView({ k: 1, x: 0, y: 0 })} title="Fit" aria-label="Reset zoom" disabled={view.k <= 1}>⟲</button>
        <span className="zoom-hint">{view.k > 1 ? 'Drag to move' : 'Scroll or pinch to zoom'}</span>
        {extra}
      </div>
    </div>
  );
}

/** A zoomable drawing, with a button to open it full screen. */
export default function ZoomFrame({ children }: { children: ReactNode }) {
  const [full, setFull] = useState(false);
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full]);
  return (
    <div className="zoom-wrap">
      <Zoomable extra={<button type="button" onClick={() => setFull(true)} title="Full screen" aria-label="Open full screen">⛶</button>}>{children}</Zoomable>
      {full && (
        <div className="zoom-overlay" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setFull(false)}>
          <div className="zoom-overlay-inner">
            <Zoomable tall>{children}</Zoomable>
            <button type="button" className="zoom-close" onClick={() => setFull(false)} aria-label="Close">✕</button>
          </div>
        </div>
      )}
    </div>
  );
}
