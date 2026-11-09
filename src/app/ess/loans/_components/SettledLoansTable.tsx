import type { ColumnDef } from "@tanstack/react-table";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileRow } from "@/shared/ui/mobile-row";
import { StatusBadge } from "@/shared/ui/status-badge";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { Loan } from "@/types/loans.type";

const columns: ColumnDef<Loan>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => (
      <div>
        <p className="font-semibold text-ink">{row.original.name}</p>
        <p className="text-[13px] text-ink-3">{row.original.loanNumber}</p>
      </div>
    ),
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row }) => formatCurrency(Number(row.original.amount)),
  },
  {
    accessorKey: "totalPaid",
    header: "Repaid",
    cell: ({ row }) => formatCurrency(Number(row.original.totalPaid)),
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => formatDay(row.original.createdAt),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: () => <StatusBadge status="paid" />,
  },
];

function SettledMobileRow({ row }: DataTableMobileRowProps<Loan>) {
  const loan = row.original;
  return (
    <MobileRow
      title={loan.name}
      subtitle={loan.loanNumber}
      trailing={<StatusBadge status="paid" />}
      details={[
        { label: "Amount", value: formatCurrency(Number(loan.amount)) },
        { label: "Created", value: formatDay(loan.createdAt) },
      ]}
    />
  );
}

export function SettledLoansTable({ data }: { data: Loan[] }) {
  return (
    <section aria-labelledby="settled-loans">
      <h2
        id="settled-loans"
        className="font-display text-lg font-semibold tracking-[-0.01em] text-ink"
      >
        Settled
      </h2>
      <DataTable columns={columns} data={data} mobileRow={SettledMobileRow} hideTableOnMobile />
    </section>
  );
}
