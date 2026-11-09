"use client";

import { PayrollSchedule } from "@/features/payroll/core/ui/payroll-schedule";
import { useReport } from "@/features/reports/hooks/use-report";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import type { EmployeeDetail } from "@/types/payRunDetails";

/** Past off-cycle runs. Each opens the same run page as a regular pay run. */
export const OffCyclePayrollHistory = () => {
  const { data, isPending, refetch } = useReport<EmployeeDetail[]>(
    ["payroll", "off-cycle", "history"],
    "/api/off-cycle-report/off-payroll-summary",
  );

  return (
    <section aria-labelledby="off-cycle-history">
      <h2 id="off-cycle-history" className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
        Off-cycle history
      </h2>
      {isPending ? (
        <Skeleton className="mt-5 h-[280px] rounded-2xl" />
      ) : !data ? (
        <div className="mt-5">
          <LoadError message="Off-cycle history didn’t load." onRetry={() => refetch()} />
        </div>
      ) : (
        <PayrollSchedule data={data} />
      )}
    </section>
  );
};
