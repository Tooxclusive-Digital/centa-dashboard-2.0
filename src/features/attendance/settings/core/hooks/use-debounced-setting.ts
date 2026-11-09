"use client";

import { useRef } from "react";

/** Waits per key, so editing a second field can't cancel the first save. */
export function useDebouncedSetting(delayMs = 1000) {
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const runDebounced = (key: string, fn: () => void) => {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(fn, delayMs);
  };

  return { runDebounced };
}
