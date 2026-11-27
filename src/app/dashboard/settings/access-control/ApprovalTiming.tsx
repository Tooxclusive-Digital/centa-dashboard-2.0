"use client";

import { useEffect, useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { SavedNumberInput, SettingRow } from "@/shared/ui/setting-controls";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

type Timing = { remindAfterDays: number; escalateAfterDays: number };

/** When waiting requests nudge the approver, then go up the line. */
export default function ApprovalTimingSettings() {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const { data, isPending, refetch } = useReport<Timing>(["approvals", "settings"], "/api/approvals/settings");
  const [timing, setTiming] = useState<Timing | null>(null);

  useEffect(() => {
    if (data) setTiming(data);
  }, [data]);

  if (isPending) return <Skeleton className="h-[160px] max-w-[840px] rounded-[20px]" />;
  if (!timing) return <LoadError message="This setting didn’t load." onRetry={() => refetch()} />;

  const save = async (next: Timing) => {
    const previous = timing;
    setTiming(next);
    try {
      await axios.patch("/api/approvals/settings", next);
      toast({ title: "Setting saved", variant: "success" });
    } catch (error) {
      setTiming(previous);
      toast({ title: extractErrorMessage(error), variant: "destructive" });
    }
  };

  return (
    <DashboardCard
      title="Waiting approvals"
      description="For leave, reimbursements, asset requests and tasks."
      className="max-w-[840px]"
    >
      <div>
        <SettingRow label="Remind the approver after" hint="Days waiting. They get one reminder. 0 turns this off." htmlFor="remind-after">
          <SavedNumberInput
            id="remind-after"
            value={timing.remindAfterDays}
            onSave={(value) => save({ ...timing, remindAfterDays: value })}
          />
        </SettingRow>
        <SettingRow
          label="Escalate after"
          hint="Days waiting. Their manager and HR can then decide it too, and are told. It also escalates straight away if the approver is on leave with no stand-in. 0 turns off the waiting limit."
          htmlFor="escalate-after"
        >
          <SavedNumberInput
            id="escalate-after"
            value={timing.escalateAfterDays}
            onSave={(value) => save({ ...timing, escalateAfterDays: value })}
          />
        </SettingRow>
      </div>
    </DashboardCard>
  );
}
