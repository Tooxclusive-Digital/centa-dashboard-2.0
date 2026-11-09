"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { PayrollSchedule } from "@/features/payroll/core/ui/payroll-schedule";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { EmployeeDetail } from "@/types/payRunDetails";

export const PayrollHistory = () => {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data, isPending, refetch } = useQuery<{ payrollSummary: EmployeeDetail[] }>({
    queryKey: ["payroll"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/payroll-report/payroll-preview");
      return res.data.data;
    },
  });

  return (
    <section aria-labelledby="payroll-history">
      <h2
        id="payroll-history"
        className="font-display text-lg font-semibold tracking-[-0.01em] text-ink"
      >
        Payroll history
      </h2>
      {isPending ? (
        <Skeleton className="mt-5 h-[280px] rounded-2xl" />
      ) : !data ? (
        <div className="mt-5">
          <LoadError message="Payroll history didn’t load." onRetry={() => refetch()} />
        </div>
      ) : (
        <PayrollSchedule
          data={data.payrollSummary?.filter(
            (run) => run.paymentStatus === "in-progress" || run.paymentStatus === "paid",
          )}
        />
      )}
    </section>
  );
};
