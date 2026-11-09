"use client";

import { useState } from "react";
import { differenceInCalendarDays, format, parseISO } from "date-fns";

import { cn } from "@/lib/utils";
import { BrandRing } from "@/shared/ui/brand-ring";
import { Calendar } from "@/shared/ui/calendar";
import { focusRingOnPanel } from "@/shared/ui/focus-ring";
import { CalendarIcon } from "@/shared/ui/icons";
import { PANEL_CLASS, days as dayCount } from "@/shared/ui/panel-meter";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

function countdown(daysAway: number) {
  if (daysAway === 0) return "Today";
  if (daysAway === 1) return "Tomorrow";
  if (daysAway < 0) return `${dayCount(-daysAway)} ago`;
  return `In ${dayCount(daysAway)}`;
}

/** Choosing the date a new pay run is for. */
export function StartStep({
  payDate,
  onChange,
}: {
  payDate?: string;
  onChange: (date: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const date = payDate ? parseISO(payDate) : undefined;

  return (
    <section aria-label="Pay run date" className={cn(PANEL_CLASS, "min-h-[220px] gap-7")}>
      <BrandRing className="-bottom-[170px] -right-24 size-80 max-md:hidden" />

      <div className="relative flex flex-col gap-2.5">
        <span className="text-sm font-medium text-panel-ink">Pay date for this run</span>
        <span className="font-display text-[28px] font-semibold leading-[1.05] tracking-[-0.025em] text-cream sm:text-[38px]">
          {date ? format(date, "EEEE, d MMMM") : "Choose a pay date"}
        </span>
        {date ? (
          <span className="self-start rounded-full bg-white/12 px-3 py-1.5 text-[13px] font-semibold text-cream">
            {countdown(differenceInCalendarDays(date, new Date()))}
          </span>
        ) : null}
      </div>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          className={cn(
            "relative inline-flex min-h-8 cursor-pointer items-center gap-1.5 self-start border-b border-cream/35 text-sm font-semibold text-cream hover:border-cream",
            focusRingOnPanel,
          )}
        >
          <CalendarIcon className="size-4" />
          Change date
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={date}
            defaultMonth={date}
            onSelect={(picked) => {
              if (picked) onChange(format(picked, "yyyy-MM-dd"));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </section>
  );
}
