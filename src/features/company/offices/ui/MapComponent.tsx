"use client";

import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { useEffect, useRef } from "react";
import { GeoSearchControl, OpenStreetMapProvider } from "leaflet-geosearch";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-geosearch/dist/geosearch.css";

// Fix Leaflet marker icons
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

type Coords = { lat: number; lng: number };

const SearchControl = ({ setCoords }: { setCoords: (coords: Coords) => void }) => {
  const map = useMap();
  const controlRef = useRef<L.Control | null>(null);

  useEffect(() => {
    const provider = new OpenStreetMapProvider();

    // A factory, not a class.
    const searchControl = GeoSearchControl({
      provider,
      style: "bar",
      autoClose: true,
      showMarker: false,
      retainZoomLevel: false,
      animateZoom: true,
    });

    controlRef.current = searchControl;
    map.addControl(searchControl);

    map.on("geosearch/showlocation", (e) => {
      const { x, y } = (e as L.LeafletEvent & { location: { x: number; y: number } }).location;
      setCoords({ lat: y, lng: x });
      map.setView([y, x], 15);
    });

    return () => {
      if (controlRef.current) {
        map.removeControl(controlRef.current);
      }
    };
  }, [map, setCoords]);

  return null;
};

const MapClickHandler = ({
  setCoords,
}: {
  setCoords: (coords: Coords) => void;
}) => {
  useMapEvents({
    click(e) {
      setCoords(e.latlng);
    },
  });
  return null;
};

export default function MapComponent({
  coords,
  setCoords,
}: {
  coords: Coords;
  setCoords: (coords: Coords) => void;
}) {
  return (
    <MapContainer
      center={[coords.lat, coords.lng]}
      zoom={13}
      scrollWheelZoom
      className="h-full z-0"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker position={[coords.lat, coords.lng]} />
      <SearchControl setCoords={setCoords} />
      <MapClickHandler setCoords={setCoords} />
    </MapContainer>
  );
}
