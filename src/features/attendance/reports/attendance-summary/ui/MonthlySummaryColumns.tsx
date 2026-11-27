import type { ColumnDef } from "@tanstack/react-table";

import { Avatars } from "@/shared/ui/avatars";
import { UserIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { cn } from "@/lib/utils";
import type { MonthlySummary } from "@/types/attendance-reports.type";

const countColumn = (
  key: "present" | "late" | "halfDays" | "onLeave" | "holidays" | "penalties",
  label: string,
): ColumnDef<MonthlySummary> => ({
  accessorKey: key,
  header: ({ column }) => <SortHeader column={column} label={label} />,
  cell: ({ row }) => <span className="tabular-nums">{row.original[key] ?? 0}</span>,
});

export const MonthlySummaryColumns: ColumnDef<MonthlySummary>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-3">
        <Avatars name={row.original.name} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-semibold capitalize text-ink">{row.original.name}</p>
          <p className="truncate text-[13px] text-ink-3">{row.original.employeeId}</p>
        </div>
      </div>
    ),
  },
  countColumn("present", "Present"),
  countColumn("late", "Late"),
  countColumn("halfDays", "Half days"),
  {
    accessorKey: "absent",
    header: ({ column }) => <SortHeader column={column} label="Absent" />,
    cell: ({ row }) => (
      <span
        className={cn(
          "tabular-nums",
          row.original.absent > 15 && "font-semibold text-danger-ink",
        )}
      >
        {row.original.absent}
      </span>
    ),
  },
  countColumn("onLeave", "On leave"),
  countColumn("holidays", "Holidays"),
  countColumn("penalties", "Penalties"),
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          {
            label: "View attendance",
            icon: UserIcon,
            href: `/dashboard/employees/${row.original.employeeUuid}?tab=attendance`,
          },
        ]}
      />
    ),
  },
];
