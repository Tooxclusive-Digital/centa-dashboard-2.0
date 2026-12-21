import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void) => {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
};

/** The browser's own full screen. iPhones don't have one for pages, so `available` is false there. */
export function useFullScreen() {
  const on = useSyncExternalStore(
    subscribe,
    () => document.fullscreenElement !== null,
    () => false,
  );
  const available = useSyncExternalStore(
    subscribe,
    () => document.fullscreenEnabled === true,
    () => false,
  );
  const leave = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  return {
    on,
    available,
    leave,
    toggle: () => {
      if (document.fullscreenElement) leave();
      else void document.documentElement.requestFullscreen().catch(() => undefined);
    },
  };
}
