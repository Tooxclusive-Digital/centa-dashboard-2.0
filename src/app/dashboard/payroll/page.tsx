"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { PayslipTable } from "@/features/payroll/core/ui/payslip.table";
import { ClientGuard } from "@/lib/guard/ClientGuard";
import { isAxiosError } from "@/lib/axios";
import { useNextPayDate } from "@/shared/hooks/use-next-pay-date";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useDeleteMutation } from "@/shared/hooks/useDeleteMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronLeftIcon,
  GridIcon,
  ReceiptIcon,
  TrashIcon,
  UsersIcon,
  WalletIcon,
} from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatTile } from "@/shared/ui/stat-tile";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { EmployeeDetail } from "@/types/payRunDetails";

import { FinalPayRunTable } from "./_components/FinalPayrunTable";
import PaySummary from "./_components/PaySummary";
import { PayrollHistory } from "./_components/PayrollHistory";
import { PayrollStepper } from "./_components/run/payroll-stepper";
import { StartStep } from "./_components/run/start-step";
import { SendPayrollForApproval } from "./_components/SendPayrollForApproval";

const STEP_DESCRIPTIONS = [
  "Pick the pay date and calculate this month’s payroll.",
  "Check the figures and add any bonuses or deductions.",
  "Send this pay run to your approvers.",
  "Download the bank advice and finish the run.",
  "This pay run is done. Payslips are ready below.",
];

function deductionsOf(employee: EmployeeDetail) {
  const voluntary = (employee.voluntaryDeductions ?? []).reduce(
    (sum, deduction) => sum + Number(deduction.amount || 0),
    0,
  );
  return (
    Number(employee.payeTax || 0) +
    Number(employee.pensionContribution || 0) +
    Number(employee.nhfContribution || 0) +
    Number(employee.salaryAdvance || 0) +
    voluntary
  );
}

export default function Payroll() {
  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();
  const queryClient = useQueryClient();

  const [activeStep, setActiveStep] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    const saved = localStorage.getItem("payrollActiveStep");
    return saved ? parseInt(saved, 10) : 0;
  });

  const [loadingStep, setLoadingStep] = useState(false);
  const [nextPayDate, setNextPayDate] = useState<string | undefined>(undefined);
  const [payrollSummary, setPayrollSummary] = useState<EmployeeDetail[]>([]);
  const [payrollRunId, setPayrollRunId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("payrollRunId");
  });
  const [finalRunId, setFinalRunId] = useState<string | null>(null);

  const [isLoadingReSync, setIsLoadingReSync] = React.useState(false);

  useEffect(() => {
    if (!payrollRunId) return;
    const sentAlready =
      localStorage.getItem(`payrollSent:${payrollRunId}`) === "true";
    setActiveStep(sentAlready ? 2 : 1);
  }, [payrollRunId]);

  const fetchApprovalStatus = async (id: string) => {
    try {
      const res = await axiosInstance.get(`/api/payroll/approval-status/${id}`);
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) return "";
      return "";
    }
  };

  const fetchPayrollSummary = async (id: string) => {
    const res = await axiosInstance.get(`/api/payroll/${id}/summary`);
    return res.data.data as EmployeeDetail[];
  };

  // ✅ CHANGE: keep refetch handle
  const {
    data: fetchedSummary,
    isLoading: isSummaryLoading,
    refetch: refetchSummary,
  } = useQuery({
    queryKey: ["payrollSummary", payrollRunId],
    enabled: !!payrollRunId && !!session?.backendTokens?.accessToken,
    queryFn: () => fetchPayrollSummary(payrollRunId as string),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  const { data: finalSummary, isLoading: isFinalSummaryLoading } = useQuery({
    queryKey: ["finalSummary", finalRunId],
    enabled:
      activeStep === 4 && !!finalRunId && !!session?.backendTokens?.accessToken,
    queryFn: () => fetchPayrollSummary(finalRunId as string),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (fetchedSummary) {
      setPayrollSummary(
        fetchedSummary.map((r) => ({ ...r, isLeaver: r.isLeaver ?? false })),
      );
    }
  }, [fetchedSummary]);

  const { data, isLoading: isLoadingStatus } = useQuery({
    queryKey: ["payrollStatus", payrollRunId],
    queryFn: async () => {
      if (!payrollRunId || !session?.backendTokens?.accessToken) return null;
      const statusData = await fetchApprovalStatus(payrollRunId);
      if (statusData?.approvalStatus === "approved" && activeStep === 2) {
        setActiveStep(3);
      }
      return statusData;
    },
    refetchInterval: activeStep === 2 ? 5000 : false,
    enabled: !!payrollRunId && !!session?.backendTokens?.accessToken,
  });

  const payDateQuery = useNextPayDate({ staleTime: 0 });
  const fetchedPayDate = payDateQuery.data;

  useEffect(() => {
    if (fetchedPayDate !== undefined) setNextPayDate(fetchedPayDate);
  }, [fetchedPayDate]);

  const createPayroll = useCreateMutation({
    endpoint: `/api/payroll/calculate-payroll-for-company/${nextPayDate}`,
    successMessage: "Payroll created successfully",
    refetchKey: "payroll pay-date",
    onSuccess: (created) => {
      const { data } = created as {
        data: {
          payrollRunId: string;
          payrollDate: string;
          employeeCount?: number;
        };
      };
      if (data?.payrollRunId) {
        localStorage.setItem("payrollRunId", data.payrollRunId);
        setPayrollRunId(data.payrollRunId);
      }
      setActiveStep(1);
    },
    onError: (error) => console.error(error),
  });

  const completePayRun = useUpdateMutation({
    endpoint: `/api/payroll/${payrollRunId}/payment-in-progress`,
    successMessage: "Payroll completed successfully",
    refetchKey: "payroll pay-date",
    onSuccess: () => {
      setFinalRunId(payrollRunId);

      if (payrollRunId) {
        localStorage.removeItem("payrollRunId");
        localStorage.removeItem(`payrollSent:${payrollRunId}`);
      }

      setPayrollRunId(null);
      setActiveStep(4);
    },
    onError: (error) => console.error(error),
  });

  const reSyncPayroll = useCreateMutation({
    endpoint: `/api/payroll/calculate-payroll-for-company/${payrollSummary[0]?.payrollDate}?includeLeavers=true`,
    successMessage: "Payroll synced successfully",
    refetchKey: "payroll pay-date",
    onSuccess: async (created) => {
      const { data } = created as {
        data: { payrollRunId?: string } | EmployeeDetail[];
      };

      const newId = Array.isArray(data)
        ? data?.[0]?.payrollRunId
        : // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (data as any)?.payrollRunId;

      if (newId && newId !== payrollRunId) {
        localStorage.setItem("payrollRunId", newId);
        setPayrollRunId(newId);
      }

      // ✅ CHANGE: force refetch of summary after sync (covers both same-id & new-id)
      await queryClient.invalidateQueries({ queryKey: ["payrollSummary"] });
      await refetchSummary();
    },
    onError: (error) => console.error(error),
  });

  const discardPayrun = useDeleteMutation({
    endpoint: `/api/payroll/${payrollRunId}/discard`,
    successMessage: "Payroll run discarded successfully",
    onSuccess: () => {
      if (payrollRunId) {
        localStorage.removeItem("payrollRunId");
        localStorage.removeItem(`payrollSent:${payrollRunId}`);
      }
      localStorage.removeItem("payrollActiveStep");
      setFinalRunId(null);
      setPayrollRunId(null);
      setPayrollSummary([]);
      setActiveStep(0);
    },
  });

  // ✅ CHANGE: always refetch summary after resync
  const handleResync = async () => {
    setIsLoadingReSync(true);
    await reSyncPayroll();
    await refetchSummary();
    setIsLoadingReSync(false);
  };

  const calculate = async () => {
    setLoadingStep(true);
    await createPayroll();
    setLoadingStep(false);
  };

  const finish = async () => {
    setLoadingStep(true);
    await completePayRun();
    setLoadingStep(false);
  };

  const employeesOnPayroll = payrollSummary.filter(
    (e) => !(e.isStarter ?? false) && !(e.isLeaver ?? false),
  );
  const startersOnPayroll = payrollSummary.filter(
    (e) => (e.isStarter ?? false) && !(e.isLeaver ?? false),
  );
  const leaversOnPayroll = payrollSummary.filter((e) => e.isLeaver ?? false);

  const total = (pick: (employee: EmployeeDetail) => number) =>
    payrollSummary.reduce((sum, employee) => sum + pick(employee), 0);

  const isLoading =
    payDateQuery.isPending || isLoadingStatus || isSummaryLoading;

  return (
    <ClientGuard
      need={["dashboard.login", "payroll.run.calculate"]}
      onMissing="/dashboard"
    >
      <PageHeader
        title={activeStep === 4 ? "Pay run complete" : "Run payroll"}
        description={STEP_DESCRIPTIONS[activeStep]}
      >
        {activeStep === 0 ? (
          <Button
            onClick={calculate}
            isLoading={loadingStep}
            disabled={!nextPayDate}
          >
            <WalletIcon />
            Calculate payroll
          </Button>
        ) : null}

        {activeStep === 1 && payrollSummary.length > 0 ? (
          <>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline">
                  <TrashIcon />
                  Discard
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Discard this pay run?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Its calculations will be removed and you’ll start again. This can’t be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep pay run</AlertDialogCancel>
                  <AlertDialogAction className="bg-danger text-white hover:bg-danger-ink" onClick={() => discardPayrun()}>Discard</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button variant="outline" onClick={handleResync} isLoading={isLoadingReSync}>
              <CheckCircleIcon />
              Sync payroll
            </Button>
            <Button onClick={() => setActiveStep(2)}>
              Continue to approval
              <ArrowRightIcon />
            </Button>
          </>
        ) : null}

        {activeStep === 2 ? (
          <Button variant="outline" onClick={() => setActiveStep(1)}>
            <ChevronLeftIcon />
            Back to review
          </Button>
        ) : null}

        {activeStep === 3 ? (
          <Button onClick={finish} isLoading={loadingStep}>
            <CheckIcon />
            Finish pay run
          </Button>
        ) : null}

        {activeStep === 4 ? (
          <Button variant="outline" asChild>
            <Link href="/dashboard/payroll/overview">
              <GridIcon />
              Back to overview
            </Link>
          </Button>
        ) : null}
      </PageHeader>

      <PayrollStepper current={activeStep} />

      {isLoading ? (
        <Skeleton className="h-[320px] rounded-[20px]" />
      ) : payDateQuery.isError && activeStep === 0 ? (
        <LoadError message="The pay date didn’t load." onRetry={() => payDateQuery.refetch()} />
      ) : (
        <>
          {activeStep === 0 ? (
            <>
              <StartStep payDate={nextPayDate} onChange={setNextPayDate} />
              <PayrollHistory />
            </>
          ) : null}

          {activeStep === 1 && payrollSummary.length > 0 ? (
            <>
              <section
                aria-label="Pay run totals"
                className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4"
              >
                <StatTile icon={<UsersIcon />} label="Employees" value={payrollSummary.length} />
                <StatTile
                  icon={<WalletIcon />}
                  label="Gross pay"
                  value={formatCurrency(total((e) => Number(e.grossSalary || 0)))}
                />
                <StatTile
                  icon={<ReceiptIcon />}
                  label="Deductions"
                  value={formatCurrency(total(deductionsOf))}
                />
                <StatTile
                  icon={<CalendarIcon />}
                  label="Net pay"
                  value={formatCurrency(total((e) => Number(e.netSalary || 0)))}
                />
              </section>

              {/* Remounts when the run changes so old rows can't linger. */}
              <PayslipTable
                key={payrollRunId ?? "no-run-main"}
                data={employeesOnPayroll}
                name=""
              />
              {startersOnPayroll.length > 0 ? (
                <PayslipTable
                  key={(payrollRunId ?? "no-run") + "-starters"}
                  data={startersOnPayroll}
                  name="New starters"
                />
              ) : null}
              {leaversOnPayroll.length > 0 ? (
                <PayslipTable
                  key={(payrollRunId ?? "no-run") + "-leavers"}
                  data={leaversOnPayroll}
                  name="Leavers"
                />
              ) : null}
            </>
          ) : null}

          {activeStep === 2 ? (
            <SendPayrollForApproval payrollRunId={payrollRunId!} data={data} />
          ) : null}

          {activeStep === 3 ? <PaySummary payrollSummary={payrollSummary} /> : null}

          {activeStep === 4 ? (
            isFinalSummaryLoading ? (
              <Skeleton className="h-[320px] rounded-2xl" />
            ) : (
              <FinalPayRunTable data={finalSummary ?? []} />
            )
          ) : null}
        </>
      )}
    </ClientGuard>
  );
}
