import type { ColumnDef } from "@tanstack/react-table";

import { safeFormatTime } from "@/features/attendance/core/ui/attendance-columns";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import type { Shift } from "@/types/shift.type";

import { endsNextDay } from "../schema/shift.schema";


const minutes = (allowed: boolean | undefined, value: number | undefined) =>
  allowed ? `${value || 0} mins` : "Off";

export const ShiftColumns: ColumnDef<Shift>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Shift" />,
    cell: ({ row }) => (
      <div className="min-w-0">
        <p className="truncate font-semibold capitalize text-ink">{row.original.name}</p>
        {row.original.locationName ? (
          <p className="truncate text-[13px] text-ink-3">{row.original.locationName}</p>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "startTime",
    header: ({ column }) => <SortHeader column={column} label="Hours" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        {safeFormatTime(row.original.startTime, "h:mm a")} –{" "}
        {safeFormatTime(row.original.endTime, "h:mm a")}
        {endsNextDay(row.original.startTime, row.original.endTime) ? " next day" : ""}
      </span>
    ),
  },
  {
    accessorKey: "workingDays",
    header: "Working days",
    cell: ({ row }) => (
      <span className="capitalize text-ink-2">
        {row.original.workingDays?.map((day) => day.slice(0, 3)).join(", ") || "–"}
      </span>
    ),
  },
  {
    accessorKey: "lateToleranceMinutes",
    header: "Late tolerance",
    cell: ({ row }) => `${row.original.lateToleranceMinutes ?? 0} mins`,
  },
  {
    accessorKey: "allowEarlyClockIn",
    header: "Early clock-in",
    cell: ({ row }) => minutes(row.original.allowEarlyClockIn, row.original.earlyClockInMinutes),
  },
  {
    accessorKey: "allowLateClockOut",
    header: "Late clock-out",
    cell: ({ row }) => minutes(row.original.allowLateClockOut, row.original.lateClockOutMinutes),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          {
            label: "Edit",
            icon: PencilIcon,
            href: `/dashboard/time/settings/shifts/${row.original.id}/edit`,
          },
          {
            label: "Delete",
            icon: TrashIcon,
            destructive: true,
            host: <DeleteIconDialog itemId={row.original.id} type="shifts" />,
          },
        ]}
      />
    ),
  },
];
