"use client";

import { useMemo, useState } from "react";
import {
  addDays,
  subDays,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  format,
  isSameDay,
} from "date-fns";

const startOfThisWeek = () => startOfWeek(new Date(), { weekStartsOn: 1 });

export function useShiftCalendarWeek() {
  const [weekStart, setWeekStart] = useState<Date>(startOfThisWeek);

  const weekEnd = useMemo(
    () => endOfWeek(weekStart, { weekStartsOn: 1 }),
    [weekStart],
  );
  const days = useMemo(
    () => eachDayOfInterval({ start: weekStart, end: weekEnd }),
    [weekStart, weekEnd],
  );

  return {
    weekStart,
    weekEnd,
    days,
    startStr: format(weekStart, "yyyy-MM-dd"),
    endStr: format(weekEnd, "yyyy-MM-dd"),
    isThisWeek: isSameDay(weekStart, startOfThisWeek()),
    handlePrevWeek: () => setWeekStart((d) => subDays(d, 7)),
    handleNextWeek: () => setWeekStart((d) => addDays(d, 7)),
    handleThisWeek: () => setWeekStart(startOfThisWeek()),
  };
}
