/** Same tints as Avatars, so text on them stays readable. */
const SHIFT_TINTS = [
  "bg-blue-soft text-blue-ink",
  "bg-green-soft text-green-ink",
  "bg-violet-soft text-violet-ink",
  "bg-amber-soft text-amber-ink",
  "bg-orange-soft text-orange-ink",
];

/** A shift keeps its colour from week to week. Each card also names its shift. */
export function getShiftTintClass(shiftId: string) {
  let hash = 0;
  for (let i = 0; i < shiftId.length; i++) {
    hash = (hash * 31 + shiftId.charCodeAt(i)) >>> 0;
  }
  return SHIFT_TINTS[hash % SHIFT_TINTS.length];
}
