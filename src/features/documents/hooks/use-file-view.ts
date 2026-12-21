"use client";

import { useSyncExternalStore } from "react";

export type FileView = "grid" | "list";

const KEY = "centa.docsView";
const listeners = new Set<() => void>();
// Where the browser won't keep it (private windows), it lasts the visit.
let inMemory: FileView = "grid";

function read(): FileView {
  try {
    return window.localStorage.getItem(KEY) === "list" ? "list" : "grid";
  } catch {
    return inMemory;
  }
}

function setFileView(view: FileView) {
  inMemory = view;
  try {
    window.localStorage.setItem(KEY, view);
  } catch {
    // Kept in memory instead.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Whether Docs shows files as a grid or a list; remembered on this browser. */
export function useFileView() {
  const view = useSyncExternalStore(subscribe, read, (): FileView => "grid");
  return [view, setFileView] as const;
}
