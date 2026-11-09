"use client";

import { useMemo, useState } from "react";

import type { ShiftEvent } from "../types/shift-event.type";

/** Picks a location from the calendar and lists the people working there. */
export function useShiftLocations(data: Record<string, ShiftEvent[]> | undefined) {
  const [chosen, setSelectedLocation] = useState("");

  const locationOptions = useMemo(() => Object.keys(data ?? {}), [data]);
  const selectedLocation = data?.[chosen] ? chosen : (locationOptions[0] ?? "");

  // People with nothing rostered come back as one row with an empty date.
  const entries = useMemo(() => data?.[selectedLocation] ?? [], [data, selectedLocation]);
  const shifts = useMemo(() => entries.filter((entry) => entry.date), [entries]);

  const employees = useMemo(
    () =>
      Array.from(new Map(entries.map((entry) => [entry.employeeId, entry])).values()).sort(
        (a, b) => a.employeeName.localeCompare(b.employeeName),
      ),
    [entries],
  );

  return { selectedLocation, setSelectedLocation, locationOptions, shifts, employees };
}
