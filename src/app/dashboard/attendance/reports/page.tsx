import Link from "next/link";

import { cn } from "@/lib/utils";
import { timeOffReportData } from "@/features/reports/config/report.data";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { ChevronRightIcon } from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";

export default function ReportsPage() {
  return (
    <>
      <PageHeader
        title="Reports"
        description="Generate and view reports on attendance and time off."
      />
      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        {timeOffReportData.map((category) => (
          <DashboardCard key={category.category} title={category.category}>
            <ul className="flex flex-col">
              {category.reports.map((report) => (
                <li key={report.title} className="border-t border-[#EEF1F3] first:border-t-0">
                  <Link
                    href={report.link}
                    className={cn(
                      "group flex items-center justify-between gap-3 rounded-lg py-3 text-sm font-medium text-ink no-underline transition-colors hover:text-primary",
                      focusRing,
                    )}
                  >
                    {report.title}
                    <ChevronRightIcon
                      className="size-4 shrink-0 text-ink-4 transition-transform group-hover:translate-x-0.5"
                      strokeWidth={2}
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </DashboardCard>
        ))}
      </div>
    </>
  );
}
