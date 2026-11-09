import { useState } from "react";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { StarIcon } from "@/shared/ui/icons";

type StarRatingInputProps = {
  value?: number;
  onChange: (val: number) => void;
  label?: string;
  disabled?: boolean;
};

export default function StarRatingInput({
  value = 0,
  onChange,
  label = "Rating",
  disabled = false,
}: StarRatingInputProps) {
  const [hover, setHover] = useState<number | null>(null);

  return (
    <div role="group" aria-label={label} className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = (hover ?? value) >= star;
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            aria-label={`${star} out of 5`}
            aria-pressed={value === star}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(null)}
            onClick={() => onChange(star)}
            className={cn(
              "cursor-pointer rounded-md p-0.5 transition-colors disabled:cursor-default",
              active ? "text-warning" : "text-line",
              focusRing,
            )}
          >
            <StarIcon className={cn("size-7", active && "fill-current")} />
          </button>
        );
      })}
    </div>
  );
}
