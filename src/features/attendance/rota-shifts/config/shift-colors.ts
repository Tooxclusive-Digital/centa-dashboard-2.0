/** Same tints as Avatars, so text on them stays readable. */
const SHIFT_TINTS = [
  "bg-[#E3EEFF] text-[#1F4E9C]",
  "bg-[#E2F4EA] text-[#166443]",
  "bg-[#ECE8FF] text-[#4B3AA8]",
  "bg-[#FFF1D6] text-[#7A5200]",
  "bg-[#FFE3D3] text-[#8A3A12]",
];

/** A shift keeps its colour from week to week. Each card also names its shift. */
export function getShiftTintClass(shiftId: string) {
  let hash = 0;
  for (let i = 0; i < shiftId.length; i++) {
    hash = (hash * 31 + shiftId.charCodeAt(i)) >>> 0;
  }
  return SHIFT_TINTS[hash % SHIFT_TINTS.length];
}
