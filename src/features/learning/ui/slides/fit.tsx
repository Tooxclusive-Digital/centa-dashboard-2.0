"use client";

import { useLayoutEffect, useRef } from "react";

const SIZES = [1, 0.94, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58];

/**
 * Keeps what's inside within its box by making it smaller, a step at a time.
 * Slides hold anything from two short points to a company's own rules, which
 * can be any length. Sizes inside are in em. A box with no height of its own,
 * as on a phone, is left alone.
 */
export function Fit({ className, children }: { className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const outer = box.current;
    const content = inner.current;
    if (!outer || !content) return;
    const fit = () => {
      const { paddingTop, paddingBottom } = getComputedStyle(outer);
      const room = outer.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom);
      for (const size of SIZES) {
        content.style.fontSize = `${size}em`;
        if (content.offsetHeight <= room + 1) break;
      }
    };
    fit();
    // The box changes with the window; the words change once the fonts arrive.
    const watch = new ResizeObserver(fit);
    watch.observe(outer);
    void document.fonts?.ready.then(fit);
    return () => watch.disconnect();
  }, []);

  return (
    <div ref={box} className={className}>
      <div ref={inner} className="w-full">
        {children}
      </div>
    </div>
  );
}
