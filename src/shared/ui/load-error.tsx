import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { AlertCircleIcon } from "@/shared/ui/icons";

/** Inline alert with a Retry link for a query that failed. */
export function LoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-3 rounded-xl border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger-ink"
    >
      <span className="flex items-center gap-2.5">
        <AlertCircleIcon className="size-[18px] shrink-0" strokeWidth={2} />
        {message}
      </span>
      <button
        type="button"
        onClick={onRetry}
        className={cn(
          "cursor-pointer rounded-md px-2 py-1 font-semibold underline underline-offset-2",
          focusRing,
        )}
      >
        Retry
      </button>
    </div>
  );
}
