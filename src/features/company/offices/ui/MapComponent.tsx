"use client";

import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useEffect, useEffectEvent } from "react";
import { GeoSearchControl, OpenStreetMapProvider } from "leaflet-geosearch";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-geosearch/dist/geosearch.css";

import { CLOCK_IN_METRES, NIGERIA, type Coords, type Pin } from "../lib/position";

// Leaflet's own icon lookup breaks under bundlers; use the CDN images below.
delete (L.Icon.Default.prototype as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.3/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.3/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.3/images/marker-shadow.png",
});

const BUILDING_ZOOM = 17;

/** The search bar, and clicks on the map. */
function Controls({ onMove }: { onMove: (to: Coords) => void }) {
  const map = useMap();
  const moved = useEffectEvent(onMove);
  useMapEvents({ click: (event) => onMove({ lat: event.latlng.lat, lng: event.latlng.lng }) });

  useEffect(() => {
    // A factory, not a class.
    const search = GeoSearchControl({
      provider: new OpenStreetMapProvider(),
      style: "bar",
      autoClose: true,
      showMarker: false,
      retainZoomLevel: false,
      animateZoom: true,
    });
    const found = (event: L.LeafletEvent) => {
      const { x, y } = (event as L.LeafletEvent & { location: { x: number; y: number } }).location;
      moved({ lat: y, lng: x });
    };
    map.addControl(search);
    map.on("geosearch/showlocation", found);
    return () => {
      map.off("geosearch/showlocation", found);
      map.removeControl(search);
    };
  }, [map]);

  return null;
}

/** Keeps the pin in view, close enough to tell buildings apart. */
function Follow({ pin }: { pin: Coords | null }) {
  const map = useMap();
  useEffect(() => {
    if (pin) map.setView([pin.lat, pin.lng], Math.max(map.getZoom(), BUILDING_ZOOM));
  }, [map, pin]);
  return null;
}

/** The OpenStreetMap map, for when Google's isn't available. */
export default function MapComponent({ pin, onMove }: { pin: Pin | null; onMove: (to: Coords) => void }) {
  const start = pin ?? NIGERIA;
  return (
    <MapContainer
      center={[start.lat, start.lng]}
      zoom={pin ? BUILDING_ZOOM : 6}
      scrollWheelZoom
      className="h-full z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pin ? (
        <>
          <Circle
            center={[pin.lat, pin.lng]}
            radius={CLOCK_IN_METRES}
            interactive={false}
            pathOptions={{ color: "#00626f", weight: 2, fillOpacity: 0.12 }}
          />
          <Marker
            position={[pin.lat, pin.lng]}
            draggable
            eventHandlers={{
              dragend: (event) => {
                const { lat, lng } = (event.target as L.Marker).getLatLng();
                onMove({ lat, lng });
              },
            }}
          />
        </>
      ) : null}
      <Follow pin={pin} />
      <Controls onMove={onMove} />
    </MapContainer>
  );
}
