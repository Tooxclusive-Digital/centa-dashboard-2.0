"use client";

import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar";
import { cn } from "@/lib/utils";

/** Tinted initials — same palette as PersonAvatar, so people match everywhere. */
const avatarColors = [
  "bg-orange-soft text-orange-ink", // peach
  "bg-violet-soft text-violet-ink", // lilac
  "bg-green-soft text-green-ink", // mint
  "bg-blue-soft text-blue-ink", // sky
  "bg-amber-soft text-amber-ink", // sand
];

const getColorClass = (name: string) => {
  if (!name || !name.trim()) return avatarColors[0];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return avatarColors[hash % avatarColors.length];
};

type Size = "sm" | "md" | "lg" | "xlg" | "2xl";

const SIZE_MAP: Record<Size, { container: string; text: string }> = {
  sm: { container: "w-8 h-8", text: "text-[11px]" },
  md: { container: "w-10 h-10", text: "text-[13px]" },
  lg: { container: "w-12 h-12", text: "text-[15px]" },
  xlg: { container: "w-28 h-28", text: "text-4xl" },
  "2xl": { container: "w-40 h-40", text: "text-5xl" },
};

type Props = {
  name?: string;
  src?: string | null;
  size?: Size;
  className?: string;
};

export function Avatars({ name, src, size = "md", className }: Props) {
  const safeName = name?.trim() || "";
  const initials = safeName
    ? safeName
        .split(/\s+/)
        .slice(0, 2)
        .map((n) => n[0])
        .join("")
        .toUpperCase()
    : "NA";

  const toneClass = getColorClass(safeName);
  const s = SIZE_MAP[size];

  return (
    <Avatar className={cn(s.container, className)}>
      {src && <AvatarImage src={src} alt={safeName} />}
      <AvatarFallback className="bg-transparent">
        <div
          className={cn(
            "flex h-full w-full items-center justify-center rounded-full font-bold",
            toneClass,
            s.text,
          )}
        >
          {initials}
        </div>
      </AvatarFallback>
    </Avatar>
  );
}
