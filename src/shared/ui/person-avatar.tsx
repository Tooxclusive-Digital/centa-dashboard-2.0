import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Tinted initials (or a photo when `src` is set). The tint is picked from the
 * name, so the same person always gets the same colour across the app.
 */
const TONES = [
  "bg-orange-soft text-orange-ink", // peach
  "bg-violet-soft text-violet-ink", // lilac
  "bg-green-soft text-green-ink", // mint
  "bg-blue-soft text-blue-ink", // sky
  "bg-amber-soft text-amber-ink", // sand
] as const;

const SIZES = {
  sm: { box: "size-8 text-xs", px: 32 },
  md: { box: "size-[38px] text-[13px]", px: 38 },
  lg: { box: "size-11 text-[15px]", px: 44 },
} as const;

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return (first + last).toUpperCase();
}

function toneFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return TONES[hash % TONES.length];
}

export function PersonAvatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const s = SIZES[size];

  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={s.px}
        height={s.px}
        className={cn("shrink-0 rounded-full object-cover", s.box, className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold",
        s.box,
        toneFor(name),
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
