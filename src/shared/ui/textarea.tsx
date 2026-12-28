import * as React from "react";

import { cn } from "@/lib/utils";
import { keepControlled } from "./keep-controlled";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-15 w-full rounded-xl border-[1.5px] border-line bg-white px-3 py-2.5 text-[15px] text-ink transition-[border-color,box-shadow] placeholder:text-ink-4 hover:border-line-strong focus-visible:outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/14 aria-[invalid=true]:border-danger disabled:cursor-not-allowed disabled:bg-surface disabled:opacity-70",
        className,
      )}
      ref={ref}
      {...keepControlled(props)}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
