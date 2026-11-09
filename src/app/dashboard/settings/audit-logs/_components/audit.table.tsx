"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";

import { ActionBadge } from "@/shared/ui/action-badge";
import { DataTable } from "@/shared/ui/data-table";
import { EyeIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import type { AuditLog } from "@/types/audit.type";

import { AuditLogDetailsSheet } from "./AuditLogDetailsSheet";

const ROLES: Record<string, string> = { super_admin: "Super admin", admin: "Admin" };

const columns: ColumnDef<AuditLog>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="User" />,
    cell: ({ row }) => (
      <div className="min-w-0">
        <p className="truncate font-medium capitalize text-ink">{row.original.name ?? "System"}</p>
        {ROLES[row.original.role] ? (
          <p className="truncate text-[13px] text-ink-3">{ROLES[row.original.role]}</p>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "timestamp",
    header: ({ column }) => <SortHeader column={column} label="When" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap">{format(new Date(row.original.timestamp), "d MMM yyyy, h:mm a")}</span>
    ),
  },
  {
    accessorKey: "action",
    header: ({ column }) => <SortHeader column={column} label="Action" />,
    cell: ({ row }) => <ActionBadge action={row.original.action} />,
  },
  {
    accessorKey: "entity",
    header: ({ column }) => <SortHeader column={column} label="Entity" />,
    cell: ({ row }) => <span className="capitalize">{row.original.entity}</span>,
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[{ label: "View details", icon: EyeIcon, host: <AuditLogDetailsSheet initialData={row.original} /> }]}
      />
    ),
  },
];

export function AuditTable({ data }: { data: AuditLog[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      filterKey="name"
      filterPlaceholder="Search users"
      defaultSorting={[{ id: "timestamp", desc: true }]}
    />
  );
}
