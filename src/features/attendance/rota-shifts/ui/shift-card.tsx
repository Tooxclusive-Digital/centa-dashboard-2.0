"use client";

import { useCallback } from "react";
import { useDrag } from "react-dnd";
import { parseISO, format } from "date-fns";

import { cn } from "@/lib/utils";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";

import { getShiftTintClass } from "../config/shift-colors";
import type { ShiftEvent } from "../types/shift-event.type";

/** "8am", or "8:30am" when it isn't on the hour. */
function shortTime(date: string, time: string) {
  const parsed = parseISO(`${date}T${time}`);
  return format(parsed, parsed.getMinutes() ? "h:mma" : "ha").toLowerCase();
}

export function ShiftCard({
  shift,
  onChangeShift,
}: {
  shift: ShiftEvent;
  onChangeShift: (shift: ShiftEvent) => void;
}) {
  const [{ isDragging }, drag] = useDrag(
    () => ({
      type: "SHIFT",
      item: shift,
      collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    }),
    [shift],
  );

  const dragRef = useCallback(
    (el: HTMLDivElement | null) => {
      drag(el);
    },
    [drag],
  );

  const date = shift.date.slice(0, 10);

  return (
    <div
      ref={dragRef}
      className={cn(
        "group flex h-full cursor-grab items-start justify-between gap-1 rounded-lg px-2 py-1.5 active:cursor-grabbing",
        getShiftTintClass(shift.shiftId),
        isDragging && "opacity-50",
      )}
    >
      <div className="min-w-0">
        <p className="truncate text-[12.5px] font-semibold leading-snug">
          {shortTime(date, shift.startTime)} – {shortTime(date, shift.endTime)}
        </p>
        <p className="truncate text-xs leading-snug">{shift.shiftName}</p>
      </div>

      <RowActions
        label={`Actions for ${shift.shiftName}`}
        triggerClassName="size-6 rounded-md text-current hover:bg-white/60 hover:text-current data-[state=open]:bg-white/60 data-[state=open]:text-current [&_svg]:size-4 focus-visible:opacity-100 data-[state=open]:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
        actions={[
          { label: "Change shift", icon: PencilIcon, onSelect: () => onChangeShift(shift) },
          {
            label: "Delete shift",
            icon: TrashIcon,
            destructive: true,
            host: <DeleteIconDialog itemId={shift.id} type="employee-shift" />,
          },
        ]}
      />
    </div>
  );
}
