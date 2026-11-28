"use client";

import { use, useState } from "react";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import Loading from "@/shared/ui/loading";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import PageHeader from "@/shared/ui/page-header";
import { format } from "date-fns";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { useToast } from "@/shared/hooks/use-toast";
import { Download } from "lucide-react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { ClientGuard } from "@/lib/guard/ClientGuard";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { CheckCircleIcon } from "@/shared/ui/icons";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

type Props = {
  params: Promise<{ id: string }>;
};

interface ApprovalStep {
  id: string;
  sequence: number;
  role: string;
  status: "pending" | "approved" | "rejected";
  minApprovals: number;
  maxApprovals: number;
  createdAt: string;
}

interface PayrollApprovalStatus {
  approvalStatus: "submitted" | "approved" | "rejected" | string;
  approvalSteps: ApprovalStep[];
  payrollDate: string;
  /** From the server: whether you can approve the waiting step. */
  canApprove?: boolean;
  /** Set when you can only because nobody in that role can today (HR covering). */
  coveringFor?: string | null;
}

export default function PayrollApprovalPage({ params }: Props) {
  const { id } = use(params);
  const { data: session, status } = useSession();
  const axiosInstance = useAxiosAuth();
  const [isLoadingDownload, setIsLoadingDownload] = useState(false);
  const { toast } = useToast();
  const [remarks, setRemarks] = useState("");

  const fetchApprovalStatus = async (
    id: string,
  ): Promise<PayrollApprovalStatus> => {
    const res = await axiosInstance.get(`/api/payroll/approval-status/${id}`);
    return res.data.data;
  };

  const { data, isLoading, isError } = useQuery<PayrollApprovalStatus>({
    queryKey: ["approval-status", id],
    queryFn: () => fetchApprovalStatus(id),
    enabled: !!session?.backendTokens?.accessToken,
  });

  const currentUserRole = session?.user?.role;
  const steps = data?.approvalSteps ?? [];
  const currentStep = steps.find((s) => s.status === "pending");
  // The server decides (fallback roles, HR covering a role nobody can take
  // today); older servers don't say, so fall back to an exact role match.
  const canApprove = data?.canApprove ?? currentUserRole === currentStep?.role;

  const updateApprovalStatus = useUpdateMutation({
    endpoint: `/api/payroll/${id}/approve`,
    successMessage: "Payroll approved successfully",
    refetchKey: "approval-status",
  });

  const handleApprove = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentStep) return;
    await updateApprovalStatus({
      remarks: remarks,
    });
  };

  if (status === "loading" || isLoading) return <Loading />;
  if (isError || !data) return <p>Error loading data</p>;

  const handleDownload = async () => {
    try {
      setIsLoadingDownload(true);
      const res = await axiosInstance.get(
        `/api/payroll-report/payment-advice/${id}?format=internal`,
        {
          headers: {
            Authorization: `Bearer ${session?.backendTokens?.accessToken}`,
          },
        },
      );

      const url = res.data?.data?.url?.url;
      if (url) {
        window.open(url, "_blank");
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to get download link.",
        });
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Something went wrong.",
      });
    } finally {
      setIsLoadingDownload(false);
    }
  };

  return (
    <ClientGuard
      need={["dashboard.login", "payroll.run.calculate"]}
      onMissing="/dashboard"
    >
      <PageHeader
        title="Payroll approval"
        description={`Approval workflow for ${format(new Date(data.payrollDate), "MMMM yyyy")}`}
      >
        <Button variant="outline" onClick={() => handleDownload()} disabled={isLoadingDownload}>
          <Download size={16} />
          Detailed report
        </Button>
      </PageHeader>

      <div className="grid max-w-[1000px] grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <DashboardCard title="Workflow">
          <ul className="flex flex-col gap-3">
            {steps.map((step, index) => (
              <li key={index} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium capitalize text-ink">
                  {step.role.replace(/_/g, " ")}
                </span>
                <StatusBadge status={step.status as StatusBadgeProps["status"]} />
              </li>
            ))}
          </ul>
        </DashboardCard>

        <DashboardCard
          title="Your approval"
          description={`Signed in as ${currentUserRole?.replace(/_/g, " ") ?? "–"}`}
        >
          {canApprove ? (
            <form onSubmit={handleApprove} className="flex flex-col gap-3">
              {data?.coveringFor ? (
                <p className="text-sm text-ink-2">
                  Nobody in {data.coveringFor} can approve this today, so you can, covering for them.
                </p>
              ) : null}
              <Textarea
                aria-label="Remarks"
                placeholder="Add optional remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
              <Button type="submit" className="self-end">
                Approve
              </Button>
            </form>
          ) : (
            <p className="text-sm text-ink-2">
              {currentStep
                ? `Waiting for ${currentStep.role.replace(/_/g, " ")} to approve.`
                : "Every approval is complete."}
            </p>
          )}
        </DashboardCard>

        <DashboardCard title="Approved so far" className="lg:col-span-2">
          {steps.some((step) => step.status === "approved") ? (
            <ul className="flex flex-col gap-2.5">
              {steps
                .filter((step) => step.status === "approved")
                .map((step) => (
                  <li key={step.id} className="flex items-center gap-2.5 text-sm capitalize text-ink">
                    <CheckCircleIcon className="size-[18px] text-success-ink" />
                    {step.role.replace(/_/g, " ")}
                  </li>
                ))}
            </ul>
          ) : (
            <EmptyNote>No approvals yet.</EmptyNote>
          )}
        </DashboardCard>
      </div>
    </ClientGuard>
  );
}
