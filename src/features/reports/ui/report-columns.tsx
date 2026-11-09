import type { ColumnDef } from "@tanstack/react-table";

import { formatCurrency } from "@/shared/utils/formatCurrency";

/** A right-aligned naira column that sorts by value. */
export function moneyColumn<T>(key: keyof T & string, label: string): ColumnDef<T> {
  return {
    id: key,
    accessorFn: (row) => Number(row[key] ?? 0),
    header: () => <div className="whitespace-nowrap text-right">{label}</div>,
    cell: ({ row }) => (
      <div className="whitespace-nowrap text-right tabular-nums">
        {formatCurrency(Number(row.original[key] ?? 0))}
      </div>
    ),
  };
}
