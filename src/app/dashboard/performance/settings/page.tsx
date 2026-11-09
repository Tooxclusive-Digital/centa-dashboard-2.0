"use client";

import { useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SavedNumberInput, SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

/**
 * Only settings the backend acts on are shown. The API stores others (self
 * review, rating scale, reminders, manager override, auto-finalise) that
 * nothing reads yet; see API_ISSUES.md.
 */
type PerformanceSettings = {
  autoCreateCycles: boolean;
  reviewFrequency: string;
  autoCreateAppraisals: boolean;
  teamResultWeight: number;
  managerDigest: boolean;
};

const FREQUENCIES = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "biannual", label: "Every six months" },
  { value: "annual", label: "Yearly" },
];

function FrequencySelect({
  id,
  value,
  disabled,
  onChange,
}: {
  id: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} className="w-44">
        <SelectValue placeholder="Choose" />
      </SelectTrigger>
      <SelectContent>
        {FREQUENCIES.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SettingsForm({ initial }: { initial: PerformanceSettings }) {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [s, setS] = useState(initial);

  const save = async <K extends keyof PerformanceSettings>(
    field: K,
    apiKey: string,
    value: PerformanceSettings[K],
  ) => {
    const previous = s[field];
    setS((current) => ({ ...current, [field]: value }));
    try {
      await axios.patch("/api/performance-settings/update", { key: apiKey, value });
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      setS((current) => ({ ...current, [field]: previous }));
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  };

  return (
    <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
      <DashboardCard title="Review cycles" description="The periods reviews and tasks are grouped into.">
        <div>
          <SettingRow
            label="Start cycles automatically"
            hint="When a cycle ends, the next one starts on its own."
            htmlFor="auto-cycles"
          >
            <Switch
              id="auto-cycles"
              checked={s.autoCreateCycles}
              onCheckedChange={(value) => save("autoCreateCycles", "auto_create_cycles", value)}
            />
          </SettingRow>
          <SettingRow
            label="Cycle length"
            hint={s.autoCreateCycles ? undefined : "Used when cycles start automatically."}
            htmlFor="review-frequency"
          >
            <FrequencySelect
              id="review-frequency"
              value={s.reviewFrequency}
              onChange={(value) => save("reviewFrequency", "review_frequency", value)}
            />
          </SettingRow>
        </div>
      </DashboardCard>

      <DashboardCard title="Team tasks" description="How shared tasks are scored in a manager review.">
        <div>
          <SettingRow
            label="Team result share (%)"
            hint="How much of a shared task's score comes from the team's result. The rest comes from the person's own contribution."
            htmlFor="team-result-weight"
          >
            <SavedNumberInput
              id="team-result-weight"
              value={s.teamResultWeight}
              onSave={(value) =>
                save("teamResultWeight", "team_result_weight", Math.min(100, Math.max(0, Math.round(value))))
              }
            />
          </SettingRow>
        </div>
      </DashboardCard>

      <DashboardCard title="Appraisals" description="A manager review for every active employee.">
        <div>
          <SettingRow
            label="Create reviews automatically"
            hint="Adds a manager review for anyone without one in the current cycle. It goes to their line manager."
            htmlFor="auto-appraisals"
          >
            <Switch
              id="auto-appraisals"
              checked={s.autoCreateAppraisals}
              onCheckedChange={(value) =>
                save("autoCreateAppraisals", "auto_create_appraisals", value)
              }
            />
          </SettingRow>
        </div>
      </DashboardCard>

      <DashboardCard title="Managers" description="Emails sent to people with reports.">
        <div>
          <SettingRow
            label="Weekly digest"
            hint="Monday morning: what's waiting for them, overdue tasks, who's off and what's coming up."
            htmlFor="manager-digest"
          >
            <Switch
              id="manager-digest"
              checked={s.managerDigest}
              onCheckedChange={(value) => save("managerDigest", "manager_digest", value)}
            />
          </SettingRow>
        </div>
      </DashboardCard>
    </div>
  );
}

export default function PerformanceSettingsPage() {
  const { data, isPending, refetch } = useReport<PerformanceSettings>(
    ["performance-settings"],
    "/api/performance-settings",
  );

  return (
    <>
      <PageHeader title="General settings" description="How review cycles and appraisals run." />
      {isPending ? (
        <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
          <Skeleton className="h-[180px] rounded-[20px]" />
          <Skeleton className="h-[180px] rounded-[20px]" />
        </div>
      ) : !data ? (
        <LoadError message="Performance settings didn’t load." onRetry={() => refetch()} />
      ) : (
        <SettingsForm
          initial={{
            autoCreateCycles: Boolean(data.autoCreateCycles),
            reviewFrequency: data.reviewFrequency || "quarterly",
            autoCreateAppraisals: Boolean(data.autoCreateAppraisals),
            teamResultWeight: data.teamResultWeight ?? 50,
            managerDigest: Boolean(data.managerDigest),
          }}
        />
      )}
    </>
  );
}
