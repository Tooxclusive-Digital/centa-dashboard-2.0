"use client";

import { useState } from "react";
import { addDays, isToday as isDateToday, subDays } from "date-fns";

export function useTimesheetDate() {
  const [date, setDate] = useState<Date>(() => new Date());
  const isToday = isDateToday(date);

  return {
    date,
    isToday,
    setDate,
    goToPreviousDay: () => setDate((d) => subDays(d, 1)),
    goToNextDay: () => setDate((d) => (isDateToday(d) ? d : addDays(d, 1))),
    goToToday: () => setDate(new Date()),
  };
}
