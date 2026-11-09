import { CheckCircleIcon, ClockIcon, FolderIcon, WalletIcon } from "@/shared/ui/icons";
import { StatTile } from "@/shared/ui/stat-tile";
import { formatCurrency } from "@/shared/utils/formatCurrency";

import type { Expense } from "./ExpenseColumns";

const sum = (items: Expense[]) => items.reduce((total, item) => total + (Number(item.amount) || 0), 0);
const requests = (count: number) => `${count} ${count === 1 ? "request" : "requests"}`;

export function ExpenseSummaryCards({ data }: { data: Expense[] }) {
  const requested = data.filter((item) => item.status === "requested");
  const pending = data.filter((item) => item.status === "pending");
  const approved = data.filter((item) => item.status === "paid" || item.status === "pending");

  const byCategory = new Map<string, number>();
  for (const item of approved) {
    byCategory.set(item.category, (byCategory.get(item.category) ?? 0) + (Number(item.amount) || 0));
  }
  const [top] = Array.from(byCategory).sort((a, b) => b[1] - a[1]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
      <StatTile
        icon={<ClockIcon />}
        label="Awaiting approval"
        value={requested.length}
        footer={requested.length ? formatCurrency(sum(requested)) : "All caught up"}
      />
      <StatTile
        icon={<WalletIcon />}
        label="Approved, not yet paid"
        value={formatCurrency(sum(pending))}
        footer={requests(pending.length)}
      />
      <StatTile
        icon={<CheckCircleIcon />}
        label="Total approved"
        value={formatCurrency(sum(approved))}
        footer={requests(approved.length)}
      />
      <StatTile
        icon={<FolderIcon />}
        label="Top category"
        value={top ? top[0] : "–"}
        footer={top ? formatCurrency(top[1]) : undefined}
      />
    </div>
  );
}
