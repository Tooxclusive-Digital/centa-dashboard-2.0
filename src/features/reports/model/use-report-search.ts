"use client";

import { useSyncExternalStore } from "react";

/**
 * What's typed in the Reports panel's search. The panel and the Reports
 * page are apart (one in the menu, one in the page), so they share it here;
 * it lasts the visit.
 */
let query = "";
const listeners = new Set<() => void>();

export function setReportSearch(next: string) {
  query = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReportSearch() {
  return useSyncExternalStore(
    subscribe,
    () => query,
    () => "",
  );
}
