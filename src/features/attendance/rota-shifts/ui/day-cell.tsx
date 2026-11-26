"use client";

import { useCallback } from "react";
import { useDrop } from "react-dnd";
import { format, isWeekend } from "date-fns";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlusIcon } from "@/shared/ui/icons";

import type { CreateShiftEventPrefill, ShiftEvent } from "../types/shift-event.type";
import { ShiftCard } from "./shift-card";

export function DayCell({
  date,
  employee,
  shifts,
  onDropShift,
  onOpenShiftModal,
  onChangeShift,
}: {
  date: Date;
  employee: ShiftEvent;
  shifts: ShiftEvent[];
  onDropShift: (shift: ShiftEvent, newDate: Date) => void;
  onOpenShiftModal: (prefill: CreateShiftEventPrefill) => void;
  onChangeShift: (shift: ShiftEvent) => void;
}) {
  const [{ isOver, canDrop }, drop] = useDrop<
    ShiftEvent,
    void,
    { isOver: boolean; canDrop: boolean }
  >(
    () => ({
      accept: "SHIFT",
      canDrop: (item) => item.employeeId === employee.employeeId,
      drop: (item) => onDropShift(item, date),
      collect: (monitor) => ({
        isOver: monitor.isOver({ shallow: true }),
        canDrop: monitor.canDrop(),
      }),
    }),
    [date, employee.employeeId, onDropShift],
  );

  const cellRef = useCallback(
    (node: HTMLTableCellElement | null) => {
      drop(node);
    },
    [drop],
  );

  return (
    <td
      ref={cellRef}
      className={cn(
        "h-[68px] border-l border-t border-line-faint p-1.5 align-top transition-colors",
        isWeekend(date) && "bg-surface/60",
        isOver && canDrop && "bg-primary-soft",
        isOver && !canDrop && "cursor-not-allowed bg-danger-soft",
      )}
    >
      {shifts.length ? (
        <div className="flex h-full flex-col gap-1">
          {shifts.map((shift) => (
            <ShiftCard key={shift.id} shift={shift} onChangeShift={onChangeShift} />
          ))}
        </div>
      ) : (
        <button
          type="button"
          aria-label={`Add shift for ${employee.employeeName} on ${format(date, "EEEE d MMMM")}`}
          onClick={() =>
            onOpenShiftModal({
              employeeId: employee.employeeId,
              date: format(date, "yyyy-MM-dd"),
              shiftId: "",
              employeeName: employee.employeeName,
              locationId: employee.locationId,
            })
          }
          className={cn(
            "flex size-full cursor-pointer items-center justify-center rounded-lg text-ink-3 transition-colors hover:bg-primary-soft hover:text-primary focus-visible:text-primary [@media(hover:hover)]:text-transparent",
            focusRing,
          )}
        >
          <PlusIcon className="size-4" strokeWidth={2} />
        </button>
      )}
    </td>
  );
}
