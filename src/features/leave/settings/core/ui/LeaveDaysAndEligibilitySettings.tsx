"use client";

import { useEffect, useState } from "react";

import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Switch } from "@/shared/ui/switch";

import { useLeaveEligibilityDaysSettings } from "../hooks/use-leave-eligibility-days-settings";
import { SavedListInput, SettingRow } from "@/shared/ui/setting-controls";

export default function LeaveDaysAndEligibilitySettings() {
  const { toast } = useToast();
  const { data, isPending, refetch, updateSetting } = useLeaveEligibilityDaysSettings();

  const [allowUnconfirmed, setAllowUnconfirmed] = useState(false);
  const [allowedTypes, setAllowedTypes] = useState<string[]>([]);
  const [excludeWeekends, setExcludeWeekends] = useState(false);
  const [weekendDays, setWeekendDays] = useState<string[]>([]);
  const [excludeHolidays, setExcludeHolidays] = useState(false);

  useEffect(() => {
    if (!data) return;
    setAllowUnconfirmed(data.allowUnconfirmedLeave);
    setAllowedTypes(data.allowedLeaveTypesForUnconfirmed);
    setExcludeWeekends(data.excludeWeekends);
    setWeekendDays(data.weekendDays);
    setExcludeHolidays(data.excludePublicHolidays);
  }, [data]);

  if (isPending) return <Skeleton className="h-[200px] max-w-[840px] rounded-2xl" />;
  if (!data) return <LoadError message="Eligibility settings didn’t load." onRetry={() => refetch()} />;

  async function save(key: string, value: string | number | boolean | string[]) {
    try {
      await updateSetting(key, value);
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  }

  return (
    <DashboardCard title="Eligibility and days" className="max-w-[840px]">
      <div>
      <SettingRow label="Allow leave for unconfirmed employees" htmlFor="allow-unconfirmed">
        <Switch
          id="allow-unconfirmed"
          checked={allowUnconfirmed}
          onCheckedChange={(value) => {
            setAllowUnconfirmed(value);
            save("allow_unconfirmed_leave", value);
          }}
        />
      </SettingRow>
      {allowUnconfirmed ? (
        <div className="border-t border-line-faint py-3.5">
          <Label htmlFor="allowed-types" className="text-sm font-medium text-ink">
            Allowed leave types
          </Label>
          <p className="mb-2 mt-0.5 text-[13px] text-ink-3">Separate with commas</p>
          <SavedListInput
            id="allowed-types"
            value={allowedTypes}
            onSave={(value) => {
              setAllowedTypes(value);
              save("allowed_leave_types_for_unconfirmed", value);
            }}
          />
        </div>
      ) : null}
      <SettingRow label="Exclude weekends from leave days" htmlFor="exclude-weekends">
        <Switch
          id="exclude-weekends"
          checked={excludeWeekends}
          onCheckedChange={(value) => {
            setExcludeWeekends(value);
            save("exclude_weekends", value);
          }}
        />
      </SettingRow>
      {excludeWeekends ? (
        <div className="border-t border-line-faint py-3.5">
          <Label htmlFor="weekend-days" className="text-sm font-medium text-ink">
            Weekend days
          </Label>
          <p className="mb-2 mt-0.5 text-[13px] text-ink-3">Separate with commas</p>
          <SavedListInput
            id="weekend-days"
            value={weekendDays}
            onSave={(value) => {
              setWeekendDays(value);
              save("weekend_days", value);
            }}
          />
        </div>
      ) : null}
      <SettingRow label="Exclude public holidays" htmlFor="exclude-holidays">
        <Switch
          id="exclude-holidays"
          checked={excludeHolidays}
          onCheckedChange={(value) => {
            setExcludeHolidays(value);
            save("exclude_public_holidays", value);
          }}
        />
      </SettingRow>
      </div>
    </DashboardCard>
  );
}
