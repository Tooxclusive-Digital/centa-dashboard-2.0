"use client";

import { useEffect, useState } from "react";

import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { Switch } from "@/shared/ui/switch";

import { useleaveapprovalsettings } from "../hooks/use-leave-approval-settings";
import { SavedNumberInput, SettingRow } from "@/shared/ui/setting-controls";

const availableRoles = [
  { label: "Manager", value: "manager" },
  { label: "HR", value: "hr_manager" },
  { label: "Super admin", value: "super_admin" },
];

export default function LeaveApprovalSettings() {
  const { toast } = useToast();
  const { data, isPending, refetch, updateSetting } = useleaveapprovalsettings();

  const [enabled, setEnabled] = useState(false);
  const [approverChain, setApproverChain] = useState<string[]>([]);
  const [autoApproveAfterDays, setAutoApproveAfterDays] = useState(0);

  useEffect(() => {
    if (!data) return;
    setEnabled(data.multiLevelApproval);
    setApproverChain(data.approverChain);
    setAutoApproveAfterDays(data.autoApproveAfterDays);
  }, [data]);

  if (isPending) return <Skeleton className="h-[200px] max-w-[840px] rounded-2xl" />;
  if (!data) return <LoadError message="Approval settings didn’t load." onRetry={() => refetch()} />;

  async function save(key: string, value: unknown, undo?: () => void) {
    try {
      await updateSetting(key, value);
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      undo?.();
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  }

  return (
    <DashboardCard
      title="Approval workflow"
      description={enabled ? "Roles sign off in the order you switch them on" : "Require more than one approver"}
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
      <div>
      {enabled
        ? availableRoles.map((role) => (
            <SettingRow key={role.value} label={role.label}>
              <Switch
                aria-label={`${role.label} approves`}
                checked={approverChain.includes(role.value)}
                onCheckedChange={(checked) => {
                  const updated = checked
                    ? [...approverChain, role.value]
                    : approverChain.filter((item) => item !== role.value);
                  setApproverChain(updated);
                  save("approver_chain", updated);
                }}
              />
            </SettingRow>
          ))
        : null}
      <SettingRow
        label="Auto-approve after"
        hint="Days with no decision before a request is approved. Requests whose leave has already started are left for a person. 0 turns this off."
        htmlFor="auto-approve"
      >
        <SavedNumberInput
          id="auto-approve"
          value={autoApproveAfterDays}
          onSave={(value) => {
            setAutoApproveAfterDays(value);
            save("auto_approve_after_days", value);
          }}
        />
      </SettingRow>
      </div>
    </DashboardCard>
  );
}
