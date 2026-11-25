"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { TrashIcon, EyeIcon, SendIcon } from "@/shared/ui/icons";
import { Button } from "@/shared/ui/button";
import { DataTable } from "@/shared/ui/data-table";
import { ColumnDef } from "@tanstack/react-table";
import { FaCheck } from "react-icons/fa";
import { StatusBadge } from "@/shared/ui/status-badge";
import Link from "next/link";
import { ChevronsUpDown } from "lucide-react";
import { Avatars } from "@/shared/ui/avatars";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import { Appraisal } from "@/types/performance/appraisal.type";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";

function getStatus(row: Appraisal): {
  label: string;
  color: "submitted" | "completed" | "not_started" | "in_progress" | "draft";
} {
  const { submittedByEmployee, submittedByManager, finalized } = row;

  if (finalized) return { label: "Finalized", color: "completed" };
  if (submittedByEmployee && submittedByManager)
    return { label: "100% Complete", color: "submitted" };
  if (submittedByEmployee || submittedByManager)
    return { label: "50% Complete", color: "in_progress" };
  return { label: "Not Started", color: "not_started" };
}

/** The ⋯ menu for one participant. Reminders are per person, so they live here. */
function ParticipantActions({ participant }: { participant: Appraisal }) {
  const sendReminder = useCreateMutation({
    endpoint: `/api/appraisals/${participant.employeeId}/reminder`,
    successMessage: "Reminder sent",
    refetchKey: "appraisal_participants",
  });
  return (
    <RowActions
      actions={[
        { label: "View", icon: EyeIcon, href: `/dashboard/performance/appraisals/participant/${participant.id}` },
        { label: "Send reminder", icon: SendIcon, onSelect: () => void sendReminder() },
        { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteIconDialog itemId={participant.id} type="participant" /> },
      ]}
    />
  );
}

const columns: ColumnDef<Appraisal & { progress: number }>[] = [
  {
    accessorKey: "employee",
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    header: ({ column }: { column: any }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Employee <ChevronsUpDown className="ml-1 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <div className="flex items-center space-x-2">
        {Avatars({ name: row.original.employeeName })}
        <div className="flex flex-col">
          <Link
            href={`/dashboard/performance/appraisals/participant/${row.original.id}`}
            className="text-primary"
          >
            <div className="capitalize font-semibold">
              {row.original.employeeName}
            </div>
          </Link>
          <span className="capitalize text-xs">
            {row.original.jobRoleName || "—"}
          </span>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "managerName",
    header: "Manager",
  },
  {
    accessorKey: "progress",
    header: "Progress",
    cell: ({ row }) => {
      const value = row.original.progress;
      let color = "bg-muted-foreground";
      if (value < 40) color = "bg-danger";
      else if (value < 80) color = "bg-warning";
      else color = "bg-success";

      return (
        <div className="flex items-center gap-2 w-40">
          <div className="w-full h-3 rounded-full bg-muted relative overflow-hidden">
            <div
              className={`h-full ${color} transition-all duration-500`}
              style={{ width: `${value}%` }}
            />
          </div>

          {value === 100 ? (
            <span className="ml-1 text-success-ink text-sm">
              <FaCheck />
            </span>
          ) : (
            <span className="text-sm font-medium min-w-[32px]">{value}%</span>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: "finalScore",
    header: "Final Score",
    cell: ({ row }) => (
      <span>
        {row.original.finalScore !== null ? row.original.finalScore : "—"}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = getStatus(row.original);
      return <StatusBadge status={status.color}>{status.label}</StatusBadge>;
    },
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <ParticipantActions participant={row.original} />,
  },
];

type ParticipantsTableProps = {
  data: Appraisal[];
};

export default function ParticipantsTable({ data }: ParticipantsTableProps) {
  const dataWithProgress =
    data &&
    data?.map((d) => ({
      ...d,
      progress:
        d.finalized || (d.submittedByEmployee && d.submittedByManager)
          ? 100
          : d.submittedByEmployee || d.submittedByManager
            ? 50
            : 0,
    }));

  return (
    <div className="mt-6">
      <DataTable columns={columns} data={dataWithProgress} />
    </div>
  );
}
