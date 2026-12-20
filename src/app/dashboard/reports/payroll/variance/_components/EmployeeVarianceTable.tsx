"use client";

import { Fragment } from "react";
import Link from "next/link";

import { EmptyNote } from "@/shared/ui/dashboard-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

type EmployeeVarianceRow = {
  employee: string;
  employeeId?: string;
  metric: string;
  variance: number;
  [key: string]: string | number | undefined;
};

export type EmployeeVariance = {
  rows: EmployeeVarianceRow[];
  columns: { field: string; title: string }[];
};

export default function EmployeeVarianceTable({ data }: { data: EmployeeVariance }) {
  if (!data.rows.length) return <EmptyNote>Appears after your second pay run.</EmptyNote>;

  const previousDate = data.columns.find((c) => c.title?.startsWith("Previous"))?.field ?? "";
  const currentDate = data.columns.find((c) => c.title?.startsWith("Current"))?.field ?? "";

  // Grouped by ID: two people can share a name.
  const grouped = data.rows.reduce<Record<string, EmployeeVarianceRow[]>>((groups, row) => {
    (groups[row.employeeId ?? row.employee] ??= []).push(row);
    return groups;
  }, {});

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Metric</TableHead>
            <TableHead>{previousDate}</TableHead>
            <TableHead>{currentDate}</TableHead>
            <TableHead>Variance (₦)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Object.entries(grouped).map(([key, metrics]) => (
            <Fragment key={key}>
              <TableRow>
                <TableCell colSpan={4} className="bg-surface font-semibold capitalize text-ink">
                  {metrics[0].employeeId ? (
                    <Link
                      href={`/dashboard/employees/${metrics[0].employeeId}`}
                      className="text-ink no-underline hover:text-primary"
                    >
                      {metrics[0].employee}
                    </Link>
                  ) : (
                    metrics[0].employee
                  )}
                </TableCell>
              </TableRow>
              {metrics.map((row, index) => (
                <TableRow key={index}>
                  <TableCell>{row.metric}</TableCell>
                  <TableCell className="tabular-nums">{row[previousDate]}</TableCell>
                  <TableCell className="tabular-nums">{row[currentDate]}</TableCell>
                  <TableCell className="tabular-nums">{row.variance}</TableCell>
                </TableRow>
              ))}
            </Fragment>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
