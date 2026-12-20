import type { ColumnDef } from "@tanstack/react-table";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { moneyColumn } from "@/features/reports/ui/report-columns";
import { SortHeader } from "@/shared/ui/sort-header";

export type LoanRepaymentSummary = {
  employeeId: string;
  employeeName: string;
  totalRepaid: string;
  repaymentCount: string;
  firstRepayment: string | null;
  lastRepayment: string | null;
};

export const LoanRepaymentColumns: ColumnDef<LoanRepaymentSummary>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => <SortHeader column={column} label="Employee" />,
    cell: ({ row }) => <span className="font-medium capitalize text-ink">{row.original.employeeName}</span>,
  },
  moneyColumn<LoanRepaymentSummary>("totalRepaid", "Total repaid"),
  {
    accessorKey: "repaymentCount",
    header: () => <div className="text-right">Repayments</div>,
    cell: ({ row }) => (
      <div className="text-right tabular-nums">{Number(row.original.repaymentCount).toLocaleString()}</div>
    ),
  },
  {
    accessorKey: "firstRepayment",
    header: "First repayment",
    cell: ({ row }) => formatDay(row.original.firstRepayment),
  },
  {
    accessorKey: "lastRepayment",
    header: "Last repayment",
    cell: ({ row }) => formatDay(row.original.lastRepayment),
  },
];
