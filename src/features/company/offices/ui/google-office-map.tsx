"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";

import { loadGoogleMaps, MAP_ID, onGoogleMapsRefused } from "../lib/google-maps";
import { CLOCK_IN_METRES, NIGERIA, type Coords, type Pin } from "../lib/position";

type Parts = {
  map: google.maps.Map;
  marker: google.maps.marker.AdvancedMarkerElement;
  circle: google.maps.Circle;
};

/** Close enough to tell one building from the next. */
const BUILDING_ZOOM = 17;

const at = ({ position }: google.maps.marker.AdvancedMarkerElement): Coords | null =>
  position ? { lat: position.lat, lng: position.lng } : null;

/** Google's map with the office's pin, and the circle people can clock in from. */
export default function GoogleOfficeMap({
  pin,
  onMove,
  onUnavailable,
}: {
  pin: Pin | null;
  /** The pin was dragged, or the map was clicked. */
  onMove: (to: Coords) => void;
  /** Google didn't load, or turned our key down. */
  onUnavailable: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const parts = useRef<Parts | null>(null);
  const [ready, setReady] = useState(false);
  const moved = useEffectEvent(onMove);
  const unavailable = useEffectEvent(onUnavailable);

  useEffect(() => {
    let gone = false;
    const stopListening = onGoogleMapsRefused(() => unavailable());

    const build = async () => {
      await loadGoogleMaps();
      const [{ Map, Circle }, { AdvancedMarkerElement }] = await Promise.all([
        google.maps.importLibrary("maps") as Promise<google.maps.MapsLibrary>,
        google.maps.importLibrary("marker") as Promise<google.maps.MarkerLibrary>,
      ]);
      if (gone || !box.current) return;

      const map = new Map(box.current, {
        center: NIGERIA,
        zoom: 6,
        mapId: MAP_ID,
        clickableIcons: false,
        streetViewControl: false,
        gestureHandling: "cooperative",
      });
      const marker = new AdvancedMarkerElement({ gmpDraggable: true, title: "The office. Drag to move it." });
      const circle = new Circle({
        radius: CLOCK_IN_METRES,
        clickable: false,
        fillColor: "#00626f",
        fillOpacity: 0.12,
        strokeColor: "#00626f",
        strokeWeight: 2,
      });

      map.addListener("click", (event: google.maps.MapMouseEvent) => {
        if (event.latLng) moved(event.latLng.toJSON());
      });
      marker.addEventListener("gmp-drag", () => circle.setCenter(at(marker)));
      marker.addEventListener("gmp-dragend", () => {
        const to = at(marker);
        if (to) moved(to);
      });

      parts.current = { map, marker, circle };
      setReady(true);
    };
    build().catch(() => {
      if (!gone) unavailable();
    });

    return () => {
      gone = true;
      stopListening();
      if (parts.current) google.maps.event.clearInstanceListeners(parts.current.map);
    };
  }, []);

  useEffect(() => {
    if (!ready || !parts.current) return;
    const { map, marker, circle } = parts.current;
    const position = pin ? { lat: pin.lat, lng: pin.lng } : null;
    marker.position = position;
    marker.map = position ? map : null;
    circle.setCenter(position);
    circle.setMap(position ? map : null);
    if (!position) return;
    if ((map.getZoom() ?? 0) < BUILDING_ZOOM - 1) {
      map.setCenter(position);
      map.setZoom(BUILDING_ZOOM);
    } else {
      map.panTo(position);
    }
  }, [ready, pin]);

  return <div ref={box} className="h-full w-full bg-fill" />;
}
