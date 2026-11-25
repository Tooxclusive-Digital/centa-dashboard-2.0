"use client";

import { useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { TrashIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { RowActions } from "@/shared/ui/row-actions";
import { SavedNumberInput, SettingRow } from "@/shared/ui/setting-controls";
import { formatCurrency } from "@/shared/utils/formatCurrency";

interface Allowance {
  type: string;
  percentage?: number;
  fixedAmount?: number;
}

interface AllowanceSettingsData {
  basicPercent: number;
  housingPercent: number;
  transportPercent: number;
  allowanceOthers: Allowance[];
}

const CORE = [
  { key: "basic", label: "Basic" },
  { key: "housing", label: "Housing" },
  { key: "transport", label: "Transport" },
] as const;

function PercentInput({
  id,
  value,
  onSave,
}: {
  id: string;
  value: number;
  onSave: (value: number) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <SavedNumberInput id={id} value={value} onSave={onSave} step="0.01" />
      <span className="text-sm text-ink-3">%</span>
    </div>
  );
}

export default function AllowanceSettings({
  size = "max-w-[840px]",
}: {
  size?: string;
}) {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [newType, setNewType] = useState("");
  const [newPercent, setNewPercent] = useState("");

  const { data, isPending, refetch } = useReport<AllowanceSettingsData>(
    ["allowance-settings"],
    "/api/payroll-settings/allowance-settings",
  );

  const updateAllowance = useUpdateMutation({
    endpoint: "/api/payroll-settings/update-payroll-setting",
    successMessage: "Setting saved",
    refetchKey: "allowance-settings onboarding",
    onSuccess: async () => {
      await axios.post("/api/company-settings/onboarding-progress", {
        module: "payroll",
        task: "salary_structure",
        status: "done",
      });
    },
  });

  if (isPending) return <Skeleton className={cn("h-[420px] rounded-2xl", size)} />;
  if (!data) return <LoadError message="Salary structure didn’t load." onRetry={() => refetch()} />;

  const others = data.allowanceOthers ?? [];
  const total =
    Math.round(
      (Number(data.basicPercent) +
        Number(data.housingPercent) +
        Number(data.transportPercent) +
        others.reduce((sum, item) => sum + Number(item.percentage ?? 0), 0)) *
        100,
    ) / 100;
  const isComplete = total === 100;

  const saveOthers = (value: Allowance[]) => updateAllowance({ key: "allowance_others", value });

  const handleAdd = async () => {
    const type = newType.trim();
    const percentage = Number(newPercent);
    if (!type || !percentage || percentage < 0) {
      toast({ title: "Enter a name and a percentage", variant: "destructive" });
      return;
    }
    if (others.some((item) => item.type.toLowerCase() === type.toLowerCase())) {
      toast({ title: `${type} already exists`, variant: "destructive" });
      return;
    }
    const saved = await saveOthers([...others, { type, percentage }]);
    if (saved) {
      setNewType("");
      setNewPercent("");
    }
  };

  return (
    <DashboardCard
      title="Salary structure"
      description="How gross pay is split. The parts must add up to 100%."
      className={size}
      action={
        <span
          className={cn(
            "inline-flex h-7 items-center rounded-full px-2.5 text-[12.5px] font-semibold tabular-nums",
            isComplete ? "bg-success-soft text-success-ink" : "bg-danger-soft text-danger-ink",
          )}
        >
          Total {total}%
        </span>
      }
    >
      <div>
        {CORE.map(({ key, label }) => (
          <SettingRow key={key} label={label} htmlFor={`percent-${key}`}>
            <PercentInput
              id={`percent-${key}`}
              value={Number(data[`${key}Percent`])}
              onSave={(value) => updateAllowance({ key: `${key}_percent`, value })}
            />
          </SettingRow>
        ))}
        {others.map((item, index) => (
          <SettingRow key={item.type} label={item.type} htmlFor={`percent-other-${index}`}>
            <div className="flex shrink-0 items-center gap-1">
              {item.percentage != null ? (
                <PercentInput
                  id={`percent-other-${index}`}
                  value={Number(item.percentage)}
                  onSave={(percentage) =>
                    saveOthers(others.map((other, i) => (i === index ? { ...other, percentage } : other)))
                  }
                />
              ) : (
                <span className="text-sm font-medium tabular-nums text-ink">
                  {item.fixedAmount != null ? formatCurrency(Number(item.fixedAmount)) : "–"}
                </span>
              )}
              <RowActions
                label={`${item.type} actions`}
                actions={[
                  {
                    label: "Remove",
                    icon: TrashIcon,
                    destructive: true,
                    onSelect: () => saveOthers(others.filter((_, i) => i !== index)),
                  },
                ]}
              />
            </div>
          </SettingRow>
        ))}
      </div>

      {isComplete ? null : (
        <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger-ink">
          These add up to {total}%. Change them so the total is 100%.
        </p>
      )}

      <div className="grid grid-cols-1 items-end gap-3 border-t border-line-faint pt-5 sm:grid-cols-[1fr_140px_auto]">
        <div className="flex flex-col gap-2">
          <Label htmlFor="new-allowance">Add an allowance</Label>
          <Input
            id="new-allowance"
            value={newType}
            onChange={(e) => setNewType(e.target.value)}
            placeholder="e.g. Utility"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="new-allowance-percent">Percentage</Label>
          <Input
            id="new-allowance-percent"
            type="number"
            min={0}
            step="0.01"
            value={newPercent}
            onChange={(e) => setNewPercent(e.target.value)}
            placeholder="e.g. 3"
          />
        </div>
        <Button variant="outline" onClick={handleAdd}>
          Add
        </Button>
      </div>
    </DashboardCard>
  );
}
