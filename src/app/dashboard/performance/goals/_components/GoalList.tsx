"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, ArchiveIcon, CheckCircleIcon, EyeIcon, XCircleIcon } from "@/shared/ui/icons";
import { Goal } from "@/types/performance/goals.type";
import { ColumnDef, type Column } from "@tanstack/react-table";
import { DataTable } from "@/shared/ui/data-table"; // assumes a reusable wrapper
import { Button } from "@/shared/ui/button";
import { format } from "date-fns";
import { ChevronsUpDown } from "lucide-react";
import { Avatars } from "@/shared/ui/avatars";
import { DeleteWithTwoIdsDialog } from "@/shared/ui/delete-with-two-Ids-dialog";
import { FaCheck } from "react-icons/fa";
import Link from "next/link";
import { StatusBadge } from "@/shared/ui/status-badge";
import GoalApprovalActions from "./GoalApprovalActions";
import { GoalsMobileRow } from "./goals-mobile-row";
import { kpiSummary } from "@/features/kpis/kpi";

interface GoalTableProps {
  goals: Goal[];
  disabledAction?: boolean;
  /** An employee's own tasks: no employee column, links stay in the portal. */
  selfService?: boolean;
}

interface GoalTableRowProps {
  row: {
    original: Goal;
  };
}


function TeamChip({ goal }: { goal: Goal }) {
  if (!goal.sharedTaskId) return null;
  return (
    <span className="ml-2 rounded-full bg-primary-soft px-2 py-0.5 text-[11.5px] font-semibold normal-case text-primary">
      Team
    </span>
  );
}

export default function GoalTable({
  goals,
  disabledAction = false,
  selfService = false,
}: GoalTableProps) {

  const columns: ColumnDef<Goal>[] = [
    !selfService && {
      accessorKey: "employee",
      header: ({ column }: { column: Column<Goal, unknown> }) => (
        <Button
          variant="ghost"
          className="px-0 hover:bg-transparent"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Employee <ChevronsUpDown className="ml-1 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }: GoalTableRowProps) => {
        return (
          <div className="flex items-center space-x-2">
            {Avatars({
              name: row.original.employee,
            })}
            <div className="flex flex-col">
              <Link
                href={`${selfService ? "/ess" : "/dashboard"}/performance/goals/${row.original.id}`}
                className="text-primary"
              >
                <div className="capitalize font-semibold">
                  {row.original.employee}
                </div>
              </Link>
              <div className="capitalize font-medium text-xs">
                {row.original.jobRoleName || "No Job Role"}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "title",
      header: "Task",
      cell: ({ row }: GoalTableRowProps) => (
        selfService && row.original.status !== "archived" ? (
          <Link
            href={`/ess/performance/goals/${row.original.id}`}
            className="font-semibold capitalize text-primary"
          >
            {row.original.title}
            <TeamChip goal={row.original} />
          </Link>
        ) : (
          <div className="font-medium">
            {row.original.title}
            <TeamChip goal={row.original} />
          </div>
        )
      ),
    },
    {
      accessorKey: "progress",
      header: "Progress",
      cell: ({ row }: GoalTableRowProps) => {
        const value = row.original.progress;

        let color = "bg-muted-foreground";
        if (value < 40) color = "bg-danger";
        else if (value < 80) color = "bg-warning";
        else color = "bg-success";

        const kpi = row.original.kpi;
        return (
          <div className="flex w-40 flex-col gap-1">
            <div className="flex items-center gap-2">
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
                <span className="text-sm font-medium min-w-8">{value}%</span>
              )}
            </div>
            {kpi ? (
              <span className="text-[12.5px] tabular-nums text-ink-3">{kpiSummary(kpi, true)}</span>
            ) : null}
          </div>
        );
      },
    },

    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }: GoalTableRowProps) => (
        <StatusBadge status={row.original.status} />
      ),
    },
    {
      accessorKey: "weight",
      header: "Weight",
      cell: ({ row }: GoalTableRowProps) => `${row.original.weight}%`,
    },
    {
      accessorKey: "dueDate",
      header: "Due",
      cell: ({ row }: GoalTableRowProps) =>
        format(new Date(row.original.dueDate), "MMMM do, yyyy"),
    },
    !disabledAction && {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }: GoalTableRowProps) => {
        const goal = row.original;
        if (selfService) {
          return (
            <RowActions
              actions={[
                goal.status !== "archived" && {
                  label: "View task",
                  icon: EyeIcon,
                  href: `/ess/performance/goals/${goal.id}`,
                },
              ]}
            />
          );
        }
        const pending = goal.status === "pending_approval";
        const active = goal.status !== "archived";
        return (
          <RowActions
            actions={[
              pending && { label: "Approve", icon: CheckCircleIcon, skipRowClick: true, host: <GoalApprovalActions goal={goal} />, hostTrigger: 0 },
              pending && { label: "Reject", icon: XCircleIcon, skipRowClick: true, host: <GoalApprovalActions goal={goal} />, hostTrigger: 1 },
              active && { label: "Edit", icon: PencilIcon, href: `/dashboard/performance/goals/${goal.id}/edit` },
              active && {
                label: "Archive",
                icon: ArchiveIcon,
                destructive: true,
                host: (
                  <DeleteWithTwoIdsDialog
                    id1={goal.id}
                    id2={goal.employeeId}
                    buildEndpoint={(goalId, employeeId) => `/api/performance-goals/${goalId}/${employeeId}/archive`}
                    successMessage="Task archived successfully"
                    refetchKey="goals"
                  />
                ),
              },
            ]}
          />
        );
      },
    },
  ].filter(Boolean) as ColumnDef<Goal>[];

  return (
    <div className="mt-4">
      <DataTable
        columns={columns}
        data={goals}
        mobileRow={selfService ? GoalsMobileRow : undefined}
      />
    </div>
  );
}
