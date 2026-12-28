export type Coords = { lat: number; lng: number };

/** Where an office is. `placeId` is set only while the pin sits where Google put it. */
export type Pin = Coords & { placeId: string | null };

/** How close someone must be to clock in. The API decides it (attendance-location.service.ts). */
export const CLOCK_IN_METRES = 100;

export const NIGERIA: Coords = { lat: 9.082, lng: 8.6753 };

/** The old form started every pin here, and saved it there if nobody moved it. */
const OLD_START: Coords = { lat: 6.5244, lng: 3.3792 };

/** An office's saved position, or null when nobody has ever pinned it. */
export function savedPin(office: {
  latitude?: number | string | null;
  longitude?: number | string | null;
  googlePlaceId?: string | null;
}): Pin | null {
  const lat = Number(office.latitude);
  const lng = Number(office.longitude);
  if (!isOnEarth({ lat, lng }) || (lat === 0 && lng === 0)) return null;
  if (lat === OLD_START.lat && lng === OLD_START.lng) return null;
  return { lat, lng, placeId: office.googlePlaceId ?? null };
}

const isOnEarth = ({ lat, lng }: Coords) => Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/**
 * The position in something pasted: "6.4281, 3.4219", or a full Google Maps
 * link. In a link the pin (!3d…!4d…) comes before the middle of the view (@…).
 */
export function pastedCoords(text: string): Coords | null {
  const number = String.raw`(-?\d{1,3}(?:\.\d+)?)`;
  const found =
    text.match(new RegExp(`^\\s*${number}\\s*,\\s*${number}\\s*$`)) ??
    text.match(new RegExp(`!3d${number}!4d${number}`)) ??
    text.match(new RegExp(`@${number},${number}`));
  if (!found) return null;
  const coords = { lat: Number(found[1]), lng: Number(found[2]) };
  return isOnEarth(coords) ? coords : null;
}
