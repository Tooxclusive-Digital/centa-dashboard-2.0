"use client";

import { useState } from "react";
import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";

import { useReport } from "@/features/reports/hooks/use-report";
import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import GenericSheet from "@/shared/ui/generic-sheet";
import { LoadError } from "@/shared/ui/load-error";
import { SortHeader } from "@/shared/ui/sort-header";

import type { LeaveBalance, LeaveSummary } from "../../types/leave.type";

const columns: ColumnDef<LeaveSummary>[] = [
  {
    accessorKey: "name",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => (
      <div className="flex items-center gap-2.5">
        {Avatars({ name: row.original.name })}
        <span className="font-medium capitalize text-ink">{row.original.name}</span>
      </div>
    ),
  },
  {
    accessorKey: "department",
    header: "Department",
    cell: ({ row }) => <span className="capitalize">{row.original.department || "–"}</span>,
  },
  {
    accessorKey: "jobRole",
    header: "Job role",
    cell: ({ row }) => <span className="capitalize">{row.original.jobRole || "–"}</span>,
  },
  {
    id: "totalBalance",
    accessorFn: (row) => Number(row.totalBalance ?? 0),
    header: () => <div className="text-right">Days left</div>,
    cell: ({ getValue }) => (
      <div className="text-right font-medium tabular-nums text-ink">{getValue<number>()}</div>
    ),
  },
];

function BalanceRows({ balances }: { balances: LeaveBalance[] }) {
  if (!balances.length) return <EmptyNote>No leave balances yet.</EmptyNote>;

  return (
    <ul className="flex flex-col gap-5">
      {balances.map((leave) => {
        const entitlement = Number(leave.entitlement);
        const used = Number(leave.used);
        const usedPercent = entitlement ? Math.min((used / entitlement) * 100, 100) : 0;
        return (
          <li key={leave.leaveTypeId}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate font-medium capitalize text-ink">{leave.leaveTypeName}</span>
              <span className="shrink-0 tabular-nums text-ink-2">
                {Number(leave.balance)} of {entitlement} days left
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-fill">
              <div className="h-full rounded-full bg-brand-core" style={{ width: `${usedPercent}%` }} />
            </div>
            <div className="mt-1.5 text-[13px] text-ink-3">{used} used</div>
          </li>
        );
      })}
    </ul>
  );
}

function BalanceDetails({ employeeId }: { employeeId: string }) {
  const { data, isPending, refetch } = useReport<LeaveBalance[]>(
    ["leave-balance", employeeId],
    `/api/leave-balance/employee/${employeeId}`,
  );

  if (isPending) return <Skeleton className="h-[180px] rounded-xl" />;
  if (!data) return <LoadError message="Balances didn’t load." onRetry={() => refetch()} />;
  return <BalanceRows balances={data} />;
}

export function LeaveBalanceTable({ data }: { data: LeaveSummary[] }) {
  const [selected, setSelected] = useState<LeaveSummary | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
      <DataTable
        columns={columns}
        data={data}
        filterKey="name"
        filterPlaceholder="Search employees"
        onRowClick={(row) => {
          setSelected(row);
          setOpen(true);
        }}
      />

      <GenericSheet
        trigger={<></>}
        title={selected?.name ?? "Leave balance"}
        description="Leave balances this year"
        position="right"
        open={open}
        onOpenChange={setOpen}
        footer={
          selected ? (
            <Button variant="outline" asChild>
              <Link href={`/dashboard/employees/${selected.employeeId}?tab=leave`}>View their leave</Link>
            </Button>
          ) : undefined
        }
      >
        <div className="mt-5">
          {selected ? <BalanceDetails employeeId={selected.employeeId} /> : null}
        </div>
      </GenericSheet>
    </>
  );
}
