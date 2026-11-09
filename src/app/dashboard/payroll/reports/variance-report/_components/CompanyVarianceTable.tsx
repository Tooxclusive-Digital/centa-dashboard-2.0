"use client";

import { EmptyNote } from "@/shared/ui/dashboard-card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

export type CompanyVariance = {
  rows: Record<string, unknown>[];
  columns: { field: string; title: string }[];
};

export default function CompanyVarianceTable({ data }: { data: CompanyVariance }) {
  if (!data.rows.length) return <EmptyNote>Appears after your second pay run.</EmptyNote>;

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            {data.columns.map((col) => (
              <TableHead key={col.field}>{col.title}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.rows.map((row, index) => (
            <TableRow key={index}>
              {data.columns.map((col) => (
                <TableCell key={col.field} className="tabular-nums">
                  {String(row[col.field] ?? "")}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
