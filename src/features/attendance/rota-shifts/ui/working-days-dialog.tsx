"use client";

import { useMemo, useState } from "react";
import { addDays, format, parseISO } from "date-fns";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import FormError from "@/shared/ui/form-error";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import type { Shift } from "@/types/shift.type";

import { useShiftsQuery } from "../hooks/use-shifts-query";
import type { ShiftEvent } from "../types/shift-event.type";

/** Monday first, as on the rota. getDay() numbers: 0 is Sunday. */
const DAYS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];
const WEEKDAYS = [1, 2, 3, 4, 5];
const SPANS = [1, 2, 4, 8, 12];

/** The shift they're on most this week, so the dialog opens on it. */
function mostUsedShift(shifts: ShiftEvent[]) {
  const counts = new Map<string, number>();
  for (const shift of shifts)
    counts.set(shift.shiftId, (counts.get(shift.shiftId) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
}

/**
 * Tick the days someone works and pick their shift, for this week and as
 * many after as you like, instead of adding one shift at a time. Days left
 * unticked are cleared for those weeks.
 */
type Person = { employeeId: string; employeeName: string; locationId?: string };

export function WorkingDaysDialog({
  open,
  onClose,
  employee,
  weekStart,
  thisWeek,
}: {
  open: boolean;
  onClose: () => void;
  employee: Person | null;
  /** The Monday shown on the rota. */
  weekStart: Date;
  /** Their shifts in the week shown. */
  thisWeek: ShiftEvent[];
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {open && employee ? (
          // Mounted per opening, so it starts from what they're on this week.
          <WorkingDaysForm
            key={employee.employeeId}
            employee={employee}
            weekStart={weekStart}
            thisWeek={thisWeek}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function WorkingDaysForm({
  employee,
  weekStart,
  thisWeek,
  onClose,
}: {
  employee: Person;
  weekStart: Date;
  thisWeek: ShiftEvent[];
  onClose: () => void;
}) {
  const { data: shifts, isLoading } = useShiftsQuery(true);
  const [days, setDays] = useState<Set<number>>(
    () =>
      new Set(
        thisWeek.map((shift) => parseISO(shift.date.slice(0, 10)).getDay()),
      ),
  );
  const [chosenShift, setChosenShift] = useState(() => mostUsedShift(thisWeek));
  const [weeks, setWeeks] = useState(4);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Shifts at their location first.
  const options = useMemo(
    () =>
      [...(shifts ?? [])].sort(
        (a, b) =>
          Number(b.locationId === employee.locationId) -
          Number(a.locationId === employee.locationId),
      ),
    [shifts, employee.locationId],
  );
  // Until one is chosen, the first shift at their location.
  const shiftId = chosenShift || options[0]?.id || "";
  const setShiftId = setChosenShift;

  const save = useUpdateMutation({
    endpoint: `/api/employee-shifts/${employee.employeeId}/working-days`,
    method: "PUT",
    successMessage: "Working days saved",
    refetchKey: "employee-shifts",
  });

  const toggle = (day: number, on: boolean) =>
    setDays((current) => {
      const next = new Set(current);
      if (on) next.add(day);
      else next.delete(day);
      return next;
    });

  const lastDay = addDays(weekStart, weeks * 7 - 1);
  const submit = async () => {
    if (!shiftId) return;
    setSaving(true);
    await save(
      {
        shiftId,
        weekdays: [...days],
        weekStart: format(weekStart, "yyyy-MM-dd"),
        weeks,
      },
      setError,
      onClose,
    );
    setSaving(false);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Working days</DialogTitle>
        <DialogDescription>
          Tick the days{" "}
          <span className="font-semibold capitalize text-ink">
            {employee.employeeName}
          </span>{" "}
          works.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-5">
        <fieldset className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-3">
            <legend className="text-sm font-medium text-ink">Days</legend>
            <span className="flex gap-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDays(new Set(WEEKDAYS))}
              >
                Mon–Fri
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDays(new Set(DAYS.map((d) => d.day)))}
              >
                Every day
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setDays(new Set())}
              >
                Clear
              </Button>
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {DAYS.map(({ day, label }) => {
              const on = days.has(day);
              return (
                <label
                  key={day}
                  className={cn(
                    "flex cursor-pointer flex-col items-center gap-2 rounded-xl border px-1 py-2.5 text-[13px] font-semibold transition-colors",
                    on
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-line bg-white text-ink-2 hover:bg-subtle",
                  )}
                >
                  {label}
                  <Checkbox
                    checked={on}
                    onCheckedChange={(value) => toggle(day, value === true)}
                    aria-label={label}
                  />
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="working-days-shift">Shift</Label>
            <Select
              value={shiftId}
              onValueChange={setShiftId}
              disabled={isLoading}
            >
              <SelectTrigger id="working-days-shift">
                <SelectValue
                  placeholder={isLoading ? "Loading shifts…" : "Choose a shift"}
                />
              </SelectTrigger>
              <SelectContent>
                {options.map((shift: Shift) => (
                  <SelectItem key={shift.id} value={shift.id}>
                    {shift.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="working-days-weeks">For</Label>
            <Select
              value={String(weeks)}
              onValueChange={(value) => setWeeks(Number(value))}
            >
              <SelectTrigger id="working-days-weeks">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SPANS.map((span) => (
                  <SelectItem key={span} value={String(span)}>
                    {span === 1 ? "This week only" : `${span} weeks`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="text-[13px] text-ink-3">
          From {format(weekStart, "EEE d MMM")} to{" "}
          {format(lastDay, "EEE d MMM")}. Days that aren’t ticked are cleared
          for those weeks.
        </p>
        {error ? <FormError message={error} /> : null}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button
          onClick={submit}
          isLoading={saving}
          disabled={!shiftId || saving}
        >
          Save working days
        </Button>
      </DialogFooter>
    </>
  );
}
