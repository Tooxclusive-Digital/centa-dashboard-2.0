/** Both are public: Google limits the key to our own site, and Railway needs a rebuild to change them. */
const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY;
/** Google's own test ID works too, but it asks live sites to have one. */
export const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_ID || "DEMO_MAP_ID";

export const hasGoogleMaps = Boolean(KEY);

declare global {
  interface Window {
    centaMapsReady?: () => void;
    /** Google calls this when it turns the key down: wrong site, no billing, or not switched on. */
    gm_authFailure?: () => void;
  }
}

let loading: Promise<void> | null = null;
let refused = false;
const listeners = new Set<() => void>();

/** Loads Google Maps once, the first time a map is shown. */
export function loadGoogleMaps(): Promise<void> {
  if (!KEY || refused) return Promise.reject(new Error("Google Maps isn’t available"));
  loading ??= new Promise<void>((resolve, reject) => {
    window.centaMapsReady = resolve;
    window.gm_authFailure = () => {
      refused = true;
      listeners.forEach((listener) => listener());
    };
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?${new URLSearchParams({
      key: KEY,
      v: "quarterly",
      loading: "async",
      callback: "centaMapsReady",
      language: "en",
      region: "NG",
    })}`;
    script.onerror = () => {
      script.remove();
      loading = null; // the next map tries again
      reject(new Error("Google Maps didn’t load"));
    };
    document.head.append(script);
  });
  return loading;
}

/** Tells you if Google turns the key down, which it can do after loading. */
export function onGoogleMapsRefused(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
