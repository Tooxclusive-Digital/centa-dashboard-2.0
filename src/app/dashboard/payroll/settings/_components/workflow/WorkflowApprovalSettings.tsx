"use client";

import { useEffect, useState } from "react";

import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import { useApprovalProration, useSavePayrollSetting } from "../use-payroll-settings";

const availableRoles = [
  { label: "Super admin", value: "super_admin" },
  { label: "Finance officer", value: "finance_officer" },
  { label: "Payroll specialist", value: "payroll_specialist" },
  { label: "HR manager", value: "hr_manager" },
];

const fallbackRoles = [
  { label: "Finance officer", value: "finance_officer" },
  { label: "Payroll specialist", value: "payroll_specialist" },
];

const withRole = (list: string[], role: string, on: boolean) =>
  on ? [...list, role] : list.filter((item) => item !== role);

export default function WorkflowApprovalSettings() {
  const { data, isPending, refetch } = useApprovalProration();
  const save = useSavePayrollSetting();

  const [enabled, setEnabled] = useState(false);
  const [approverChain, setApproverChain] = useState<string[]>([]);
  const [fallbackApprovers, setFallbackApprovers] = useState<string[]>([]);

  useEffect(() => {
    if (!data) return;
    setEnabled(Boolean(data.multiLevelApproval));
    setApproverChain(data.approverChain ?? []);
    setFallbackApprovers(data.approvalFallback ?? []);
  }, [data]);

  if (isPending) return <Skeleton className="h-[120px] max-w-[840px] rounded-2xl" />;
  if (!data) return <LoadError message="Approval settings didn’t load." onRetry={() => refetch()} />;

  return (
    <DashboardCard
      title="Approval workflow"
      description="Require more than one approver before payroll is processed."
      className="max-w-[840px]"
      action={
        <Switch
          aria-label="Multi-level approval"
          checked={enabled}
          onCheckedChange={(next) => {
            setEnabled(next);
            save("multi_level_approval", next, () => setEnabled(!next));
          }}
        />
      }
    >
      {enabled ? (
        <>
          <div>
            <p className="mb-3 text-sm font-semibold text-ink">Approvers</p>
            {availableRoles.map((role) => (
              <SettingRow key={role.value} label={role.label} htmlFor={`role-${role.value}`}>
                <Switch
                  id={`role-${role.value}`}
                  checked={approverChain.includes(role.value)}
                  onCheckedChange={(checked) => {
                    const previous = approverChain;
                    setApproverChain(withRole(previous, role.value, checked));
                    save("approver_chain", withRole(previous, role.value, checked), () =>
                      setApproverChain(previous),
                    );
                  }}
                />
              </SettingRow>
            ))}
          </div>
          <div className="border-t border-line-faint pt-5">
            <p className="text-sm font-semibold text-ink">Fallback approvers</p>
            <p className="mb-3 mt-0.5 text-[13px] text-ink-3">
              They can approve if the main approver is unavailable.
            </p>
            {fallbackRoles.map((role) => (
              <SettingRow key={role.value} label={role.label} htmlFor={`fallback-${role.value}`}>
                <Switch
                  id={`fallback-${role.value}`}
                  checked={fallbackApprovers.includes(role.value)}
                  onCheckedChange={(checked) => {
                    const previous = fallbackApprovers;
                    setFallbackApprovers(withRole(previous, role.value, checked));
                    save("approval_fallback", withRole(previous, role.value, checked), () =>
                      setFallbackApprovers(previous),
                    );
                  }}
                />
              </SettingRow>
            ))}
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-3">Payroll needs one approval.</p>
      )}
    </DashboardCard>
  );
}
