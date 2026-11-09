import { PlusIcon } from "@/shared/ui/icons";

export { PlusIcon };

export function MinusIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden className={className}>
      <path d="M5 12h14" />
    </svg>
  );
}
