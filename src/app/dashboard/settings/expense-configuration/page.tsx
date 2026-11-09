"use client";

import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { ApprovalWorkflowCard } from "@/shared/ui/approval-workflow-card";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

const APPROVERS = [
  { label: "Line manager", value: "manager" },
  { label: "Finance manager", value: "finance_manager" },
];

const FALLBACKS = [
  { label: "CEO", value: "super_admin" },
  { label: "HR manager", value: "hr_manager" },
];

type ExpenseSettings = { multiLevelApproval: boolean; approverChain: string[]; fallbackRoles?: string[] };

export default function ExpenseApprovalSettings() {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const { data, isPending, refetch } = useReport<ExpenseSettings>(["expense-approval-settings"], "/api/expense-settings");

  const save = async (key: string, value: boolean | string[], undo?: () => void) => {
    try {
      await axios.patch("/api/expense-settings/update-expense-setting", { key, value });
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      undo?.();
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  };

  return (
    <>
      <PageHeader title="Expense approvals" description="Who approves expense requests." />
      {isPending ? (
        <Skeleton className="h-[160px] max-w-[840px] rounded-[20px]" />
      ) : !data ? (
        <LoadError message="Expense settings didn’t load." onRetry={() => refetch()} />
      ) : (
        <ApprovalWorkflowCard settings={data} approverRoles={APPROVERS} fallbackRoles={FALLBACKS} save={save} />
      )}
    </>
  );
}
