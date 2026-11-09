import { cn } from "@/lib/utils";

/**
 * Centa's C-ring mark (coral ring, teal core, coral dot), used large and
 * cropped as decoration on brand panels, and small as the collapsed-nav logo.
 * Positioned absolutely by default; pass `static` to place it in flow.
 */
export function BrandRing({
  className,
  label,
  static: isStatic = false,
}: {
  className?: string;
  /** Accessible name when the mark stands in for the logo. */
  label?: string;
  static?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 560 560"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      className={cn("pointer-events-none", !isStatic && "absolute", className)}
    >
      <circle
        cx="280"
        cy="280"
        r="210"
        fill="none"
        strokeWidth="70"
        strokeDasharray="1085 235"
        transform="rotate(32 280 280)"
        className="stroke-coral"
      />
      <circle cx="280" cy="280" r="118" className="fill-brand-core" />
      <circle cx="468" cy="280" r="34" className="fill-coral" />
    </svg>
  );
}
