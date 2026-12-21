import { cn } from "@/lib/utils";

/** "6 of 13 lessons" as a bar. The words beside it say the same. */
export function ProgressLine({ done, total, className }: { done: number; total: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn("h-2 w-full overflow-hidden rounded-full bg-fill", className)}>
      <div className="h-full rounded-full bg-primary" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
    </div>
  );
}
