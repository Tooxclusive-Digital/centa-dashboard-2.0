"use client";

import { useCallback, useSyncExternalStore } from "react";
import { useSession } from "next-auth/react";

/**
 * The reports someone has starred, kept in this browser per account.
 * Read through useSyncExternalStore so the server render (nothing starred)
 * and the browser agree, and every open tab stays in step.
 */
const EVENT = "centa:starred-reports";
const EMPTY: readonly string[] = [];
const cache = new Map<string, { raw: string | null; ids: readonly string[] }>();

function read(key: string): readonly string[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return EMPTY;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.ids;
  let ids: readonly string[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) ids = parsed.filter((id): id is string => typeof id === "string");
  } catch {
    ids = EMPTY;
  }
  cache.set(key, { raw, ids });
  return ids;
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function useStarredReports() {
  const { data: session } = useSession();
  const key = `centa:starred-reports:${session?.user?.id ?? "anon"}`;

  const starred = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY,
  );

  const toggle = useCallback(
    (id: string) => {
      const current = read(key);
      const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        return;
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key],
  );

  return { starred, toggle };
}
