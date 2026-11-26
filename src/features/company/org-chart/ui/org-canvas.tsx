"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { MinusIcon, PlusIcon } from "./org-icons";
import { CARD_H, CARD_W, type OrgLayout } from "../model/layout";
import type { OrgNode } from "../types/org-chart.type";

type View = { x: number; y: number; k: number };
const MIN_K = 0.2;
const MAX_K = 1.6;
const PAD = 48;
const clampK = (k: number) => Math.min(MAX_K, Math.max(MIN_K, k));

export type OrgCanvasHandle = {
  fit: () => void;
  centerOn: (id: string) => void;
};

/**
 * Pan and zoom over a laid-out chart. Trackpad scroll pans, pinch or
 * ctrl/⌘-scroll zooms around the pointer, dragging pans. Only cards inside
 * the view are rendered, so big companies stay quick.
 */
export const OrgCanvas = React.forwardRef<
  OrgCanvasHandle,
  {
    layout: OrgLayout;
    highlight: Set<string>;
    renderCard: (node: OrgNode) => React.ReactNode;
    className?: string;
  }
>(function OrgCanvas({ layout, highlight, renderCard, className }, ref) {
  const box = React.useRef<HTMLDivElement>(null);
  const [view, setView] = React.useState<View>({ x: PAD, y: PAD, k: 1 });
  const [size, setSize] = React.useState({ w: 0, h: 0 });
  const [animate, setAnimate] = React.useState(false);
  const viewRef = React.useRef(view);
  React.useLayoutEffect(() => {
    viewRef.current = view;
  });

  const moveTo = React.useCallback((next: View, smooth = true) => {
    setAnimate(smooth);
    setView(next);
    if (smooth) window.setTimeout(() => setAnimate(false), 320);
  }, []);

  const fit = React.useCallback(() => {
    const el = box.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const k = clampK(Math.min(1, (w - PAD * 2) / layout.width, (h - PAD * 2) / layout.height));
    moveTo({ k, x: (w - layout.width * k) / 2, y: Math.max(PAD, (h - layout.height * k) / 2) });
  }, [layout.width, layout.height, moveTo]);

  const centerOn = React.useCallback(
    (id: string) => {
      const el = box.current;
      const item = layout.at.get(id);
      if (!el || !item) return;
      const k = Math.max(viewRef.current.k, 0.85);
      moveTo({
        k,
        x: el.clientWidth / 2 - (item.x + CARD_W / 2) * k,
        y: el.clientHeight / 3 - (item.y + CARD_H / 2) * k,
      });
    },
    [layout.at, moveTo],
  );

  React.useImperativeHandle(ref, () => ({ fit, centerOn }), [fit, centerOn]);

  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const zoomAt = React.useCallback((factor: number, cx: number, cy: number) => {
    setAnimate(false);
    setView((v) => {
      const k = clampK(v.k * factor);
      return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k };
    });
  }, []);

  // Wheel must be non-passive to stop the page scrolling instead.
  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      if (event.ctrlKey || event.metaKey) {
        zoomAt(Math.exp(-event.deltaY * 0.01), event.clientX - rect.left, event.clientY - rect.top);
      } else {
        setAnimate(false);
        setView((v) => ({ ...v, x: v.x - event.deltaX, y: v.y - event.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  // Drag to pan, two fingers to pinch. A drag of a few pixels still counts as a click.
  const pointers = React.useRef(new Map<number, { x: number; y: number }>());
  const dragged = React.useRef(false);
  const pinch = React.useRef<number | null>(null);
  const origin = React.useRef({ x: 0, y: 0 });

  const onPointerDown = (event: React.PointerEvent) => {
    if ((event.target as HTMLElement).closest("input, textarea, select")) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    origin.current = { x: event.clientX, y: event.clientY };
    dragged.current = false;
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const last = pointers.current.get(event.pointerId);
    if (!last) return;
    const now = { x: event.clientX, y: event.clientY };

    if (pointers.current.size === 2) {
      pointers.current.set(event.pointerId, now);
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current) {
        const rect = box.current!.getBoundingClientRect();
        zoomAt(distance / pinch.current, (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top);
      }
      pinch.current = distance;
      dragged.current = true;
      return;
    }

    if (!dragged.current) {
      // Measured from the press, so a slow drag still starts.
      if (Math.hypot(now.x - origin.current.x, now.y - origin.current.y) < 4) return;
      // Capture only once it's a drag, or the card under the pointer never gets its click.
      box.current?.setPointerCapture(event.pointerId);
      dragged.current = true;
    }
    pointers.current.set(event.pointerId, now);
    setAnimate(false);
    setView((v) => ({ ...v, x: v.x + now.x - last.x, y: v.y + now.y - last.y }));
  };
  const onPointerUp = (event: React.PointerEvent) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  };

  // Only what's in view (plus a margin) is put on the page.
  const margin = 200 / view.k;
  const left = -view.x / view.k - margin;
  const top = -view.y / view.k - margin;
  const right = left + size.w / view.k + margin * 2;
  const bottomEdge = top + size.h / view.k + margin * 2;
  const visible = layout.placed.filter(
    (item) => item.x + CARD_W > left && item.x < right && item.y + CARD_H > top && item.y < bottomEdge,
  );

  return (
    <div
      ref={box}
      className={cn(
        "relative cursor-grab touch-none select-none overflow-hidden active:cursor-grabbing",
        "bg-[radial-gradient(circle,#DCE3E8_1px,transparent_1px)] [background-size:22px_22px]",
        className,
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={(event) => {
        // A pan shouldn't also click the card it started on.
        if (dragged.current) {
          event.stopPropagation();
          dragged.current = false;
        }
      }}
    >
      <div
        className={cn("absolute left-0 top-0 origin-top-left", animate && "transition-transform duration-300 ease-out")}
        style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
      >
        <svg
          aria-hidden
          width={layout.width}
          height={layout.height}
          className="pointer-events-none absolute left-0 top-0 overflow-visible"
        >
          <g fill="none" strokeLinejoin="round" strokeWidth={1.5}>
            {layout.edges.map((edge) => (
              <path key={`${edge.from}-${edge.to}`} d={edge.d} stroke="#CDD5DC" />
            ))}
            {layout.edges
              .filter((edge) => highlight.has(edge.from) && highlight.has(edge.to))
              .map((edge) => (
                <path key={`hl-${edge.from}-${edge.to}`} d={edge.d} stroke="#00809A" strokeWidth={2} />
              ))}
          </g>
        </svg>
        {visible.map(({ node, x, y }) => (
          <div
            key={node.id}
            className="absolute left-0 top-0 animate-in fade-in-0 duration-200"
            style={{ transform: `translate(${x}px, ${y}px)`, width: CARD_W, height: CARD_H }}
          >
            {renderCard(node)}
          </div>
        ))}
      </div>

      <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-xl border border-line-soft bg-white/95 p-1 shadow-[0_6px_18px_rgba(20,33,43,0.08)] backdrop-blur">
        <ZoomButton label="Zoom out" onClick={() => zoomAt(1 / 1.2, size.w / 2, size.h / 2)}>
          <MinusIcon />
        </ZoomButton>
        <span className="w-11 text-center text-[12.5px] font-semibold tabular-nums text-ink-2">
          {Math.round(view.k * 100)}%
        </span>
        <ZoomButton label="Zoom in" onClick={() => zoomAt(1.2, size.w / 2, size.h / 2)}>
          <PlusIcon />
        </ZoomButton>
        <span aria-hidden className="mx-0.5 h-5 w-px bg-line-soft" />
        <button
          type="button"
          onClick={fit}
          className={cn("h-8 rounded-lg px-2.5 text-[12.5px] font-semibold text-ink-2 hover:bg-[#F2F6F7]", focusRing)}
        >
          Fit
        </button>
      </div>
    </div>
  );
});

function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn("flex size-8 items-center justify-center rounded-lg text-ink-2 hover:bg-[#F2F6F7]", focusRing)}
    >
      {children}
    </button>
  );
}
