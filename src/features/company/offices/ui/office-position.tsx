"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import { Button } from "@/shared/ui/button";
import { MapPinIcon } from "@/shared/ui/icons";

import { CLOCK_IN_METRES, type Coords, type Pin } from "../lib/position";

const GoogleOfficeMap = dynamic(() => import("./google-office-map"), { ssr: false });
/** OpenStreetMap, for when there's no Google key, or Google doesn't load or turns it down. */
const BasicMap = dynamic(() => import("./MapComponent"), { ssr: false });

const locate = () =>
  new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("unsupported"));
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10_000 });
  });

/** The office's pin on the map. Staff can only clock in around it. */
export function OfficePosition({
  pin,
  onPin,
  google,
  onGoogleUnavailable,
  error,
}: {
  pin: Pin | null;
  onPin: (pin: Pin) => void;
  /** Google's map, or OpenStreetMap when it isn't available. */
  google: boolean;
  onGoogleUnavailable: () => void;
  error?: string;
}) {
  const [locating, setLocating] = useState(false);
  /** About the pin it was written for, so it goes once the pin is somewhere else. */
  const [note, setNote] = useState<{ text: string; pin: Pin | null } | null>(null);

  const move = ({ lat, lng }: Coords) => onPin({ lat, lng, placeId: null });

  const useMyLocation = async () => {
    setLocating(true);
    try {
      const { coords } = await locate();
      const metres = Math.round(coords.accuracy);
      const here: Pin = { lat: coords.latitude, lng: coords.longitude, placeId: null };
      onPin(here);
      if (metres > CLOCK_IN_METRES / 2) {
        setNote({
          text: `This device is only sure to within ${metres.toLocaleString()} metres. Drag the pin onto the building.`,
          pin: here,
        });
      }
    } catch (failure) {
      setNote({
        text:
          (failure as GeolocationPositionError).code === 1
            ? "Your browser isn’t allowed to share your location. Allow it, or find the office on the map."
            : "We couldn’t get your location. Find the office on the map instead.",
        pin,
      });
    } finally {
      setLocating(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Button
        type="button"
        variant="outline"
        className="h-11 sm:self-start"
        onClick={useMyLocation}
        isLoading={locating}
      >
        <MapPinIcon className="size-4" />
        Use my location
      </Button>

      <div className="relative z-0 h-[340px] overflow-hidden rounded-xl border border-line-soft">
        {google ? (
          <GoogleOfficeMap pin={pin} onMove={move} onUnavailable={onGoogleUnavailable} />
        ) : (
          <BasicMap pin={pin} onMove={move} />
        )}
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-danger-ink">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[13px] text-ink-3">
        <p aria-live="polite">
          {(note?.pin === pin && note?.text) ||
            (pin
              ? `People can clock in inside the circle, ${CLOCK_IN_METRES} metres around the pin. Drag the pin onto the building.`
              : "No pin yet, so nobody can clock in here. Find its address, or click it on the map.")}
        </p>
        {pin ? (
          <span className="tabular-nums">
            {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
          </span>
        ) : null}
      </div>
    </div>
  );
}
