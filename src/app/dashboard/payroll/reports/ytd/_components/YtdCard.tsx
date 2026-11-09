import { StatTile } from "@/shared/ui/stat-tile";
import { formatCurrency } from "@/shared/utils/formatCurrency";

export type Totals = {
  gross_salary_ytd: number | string;
  net_salary_ytd: number | string;
  paye_tax_ytd: number | string;
  pension_contribution_ytd: number | string;
  employer_pension_contribution_ytd: number | string;
  nhf_contribution_ytd: number | string;
};

export default function YtdCard({ totals }: { totals: Totals | undefined }) {
  const items = [
    { label: "Gross salary", value: totals?.gross_salary_ytd },
    { label: "Net salary", value: totals?.net_salary_ytd },
    { label: "PAYE", value: totals?.paye_tax_ytd },
    { label: "Employee pension", value: totals?.pension_contribution_ytd },
    { label: "Employer pension", value: totals?.employer_pension_contribution_ytd },
    { label: "NHF", value: totals?.nhf_contribution_ytd },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
      {items.map((item) => (
        <StatTile key={item.label} label={item.label} value={formatCurrency(Number(item.value ?? 0))} />
      ))}
    </div>
  );
}
