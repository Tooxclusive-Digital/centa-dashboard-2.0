"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";

import { DataTable } from "@/shared/ui/data-table";
import { Button } from "@/shared/ui/button";
import { ChevronUpDown } from "@/shared/ui/chevron-up-down";
import DataTableRowActions from "../../../../shared/ui/data-table-row-actions";

import { Employee } from "@/types/employees.type";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { Avatars } from "@/shared/ui/avatars";
import { Badge } from "@/shared/ui/badge";
import { SortHeader } from "@/shared/ui/sort-header";

import type { EmployeeGap } from "../missing-details";
import { MissingLinks } from "./missing-links";

/**
 * Employment status → badge tone. Leavers read as neutral rather than as an
 * error: someone resigning is an ordinary outcome, not a problem to flag.
 */
const STATUS_VARIANT: Record<
  string,
  "paid" | "pending" | "completed" | "outline" | "rejected"
> = {
  active: "paid",
  probation: "pending",
  onboarding: "pending",
  on_leave: "pending",
  resigned: "outline",
  terminated: "outline",
  inactive: "outline",
};

/** Matches the labels used elsewhere: "Resigned" reads oddly next to a count. */
const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  probation: "On probation",
  onboarding: "Onboarding",
  on_leave: "On leave",
  resigned: "Left",
  terminated: "Exited",
  inactive: "Inactive",
};

export const employeeColumns: ColumnDef<Employee | undefined>[] = [
  {
    accessorKey: "firstName",
    // Name, email and employee number are all rendered in this cell, so the
    // filter matches all three: typing an email returned nothing when this
    // matched firstName alone.
    filterFn: (row, _id, value) => {
      const q = String(value ?? "").toLowerCase();
      if (!q) return true;
      const e = row.original;
      return [e?.firstName, e?.lastName, e?.email, e?.employeeNumber]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q));
    },
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Employee <ChevronUpDown />
      </Button>
    ),
    // Name, email and employee number in one cell. They are all identity — as
    // separate columns they pushed the useful fields off to the right and left
    // the table scrolling sideways.
    cell: ({ row }) => {
      const firstName = row.original?.firstName as string;
      const lastName = row.original?.lastName as string;
      const name = `${firstName} ${lastName}`;

      return (
        <div className="flex items-center gap-3">
          <Avatars
            name={name}
            src={row.original?.avatarUrl || undefined}
            size="md"
          />
          <div className="min-w-0">
            <Link
              href={`/dashboard/employees/${row.original?.id}`}
              className="capitalize cursor-pointer hover:underline text-brand font-medium block truncate"
            >
              {firstName} {lastName}
            </Link>
            <div className="text-xs text-muted-foreground truncate">
              {row.original?.email}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "employeeNumber",
    header: "ID",
    cell: ({ row }) => (
      <div className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
        {row.getValue("employeeNumber")}
      </div>
    ),
  },
  {
    accessorKey: "jobRole",
    header: "Role",
    // Role and department stacked: you read them together to place someone in
    // the org, and separately they were two columns of near-identical width.
    cell: ({ row }) => (
      <div className="min-w-0">
        {row.original?.jobRole ? (
          <div className="capitalize truncate">{row.original.jobRole}</div>
        ) : (
          <div className="truncate font-normal text-ink-3">No job role</div>
        )}
        <div className="text-xs text-muted-foreground capitalize truncate">
          {row.original?.department || <span className="normal-case">No department</span>}
        </div>
      </div>
    ),
  },
  {
    accessorKey: "employmentStatus",
    header: "Status",
    cell: ({ row }) => {
      const status = (row.getValue("employmentStatus") as string) ?? "";
      const key = status.toLowerCase();
      return (
        <Badge variant={STATUS_VARIANT[key] ?? "outline"}>
          {STATUS_LABEL[key] ?? status}
        </Badge>
      );
    },
  },
  {
    accessorKey: "annualGross",
    header: () => <div className="text-right">Monthly</div>,
    cell: ({ row }) => {
      const salary = Number(row.getValue("annualGross"));
      if (!salary) {
        return <div className="whitespace-nowrap text-right font-normal text-ink-3">No salary</div>;
      }
      return (
        <div className="text-right font-medium tabular-nums whitespace-nowrap">
          {formatCurrency(salary / 12)}
        </div>
      );
    },
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <DataTableRowActions
          row={row}
          basePath="employees"
          getId={(d) => d?.id}
        />
      </div>
    ),
  },
];

/** Someone whose record isn't complete, with what's still to add. */
export type IncompleteEmployee = Employee & { missing: EmployeeGap[] };

const incompleteColumns: ColumnDef<IncompleteEmployee>[] = [
  ...(employeeColumns.slice(0, 1) as unknown as ColumnDef<IncompleteEmployee>[]),
  {
    id: "missing",
    accessorFn: (employee) => employee.missing.length,
    header: ({ column }) => <SortHeader column={column} label="Still to add" />,
    cell: ({ row: { original: employee } }) => (
      <MissingLinks
        employeeId={employee.id}
        name={`${employee.firstName} ${employee.lastName}`}
        missing={employee.missing}
      />
    ),
  },
];

/** People with something missing. Each gap links to where it's added. */
export function MissingDetailsTable({ data }: { data: IncompleteEmployee[] }) {
  return (
    <DataTable
      columns={incompleteColumns}
      data={data}
      filterKey="firstName"
      filterPlaceholder="Search name, email or ID"
    />
  );
}

export function EmployeesTable({ data }: { data: Employee[] | undefined }) {
  const router = useRouter();

  return (
    <DataTable
      columns={employeeColumns}
      data={data ?? []}
      onRowClick={(employee) => {
        if (employee?.id) router.push(`/dashboard/employees/${employee.id}`);
      }}
      // If your DataTable supports search, this gives you the same “Filter name” behavior.
      filterKey="firstName"
      filterPlaceholder="Search name, email or ID"
    />
  );
}
