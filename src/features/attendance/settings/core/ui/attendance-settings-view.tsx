"use client";

import { useState } from "react";

import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { SavedNumberInput, SavedTimeInput, SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import { useAttendanceSettingsQuery } from "../hooks/use-attendance-settings-query";
import { useUpdateAttendanceSetting } from "../hooks/use-update-attendance-setting";
import type { AttendanceSettings } from "../types/attendance-settings.type";

function SettingsForm({ initial }: { initial: AttendanceSettings }) {
  const [s, setS] = useState(initial);
  const { updateAttendanceSetting } = useUpdateAttendanceSetting();

  const save = async <K extends keyof AttendanceSettings>(
    field: K,
    apiKey: string,
    value: AttendanceSettings[K],
  ) => {
    const previous = s[field];
    setS((current) => ({ ...current, [field]: value }));
    const saved = await updateAttendanceSetting(apiKey, value);
    if (!saved) setS((current) => ({ ...current, [field]: previous }));
  };

  return (
    <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
      <DashboardCard title="Working hours">
        <div>
          <SettingRow
            label="Use shifts"
            hint="Time people against their rostered shift. The hours below apply when they have none."
            htmlFor="use-shifts"
          >
            <Switch
              id="use-shifts"
              checked={s.useShifts}
              onCheckedChange={(value) => save("useShifts", "use_shifts", value)}
            />
          </SettingRow>
          <SettingRow label="Default start time" htmlFor="start-time">
            <SavedTimeInput
              id="start-time"
              value={s.defaultStartTime}
              onSave={(value) => save("defaultStartTime", "default_start_time", value)}
            />
          </SettingRow>
          <SettingRow label="Default end time" htmlFor="end-time">
            <SavedTimeInput
              id="end-time"
              value={s.defaultEndTime}
              onSave={(value) => save("defaultEndTime", "default_end_time", value)}
            />
          </SettingRow>
          <SettingRow label="Default working days" htmlFor="working-days">
            <SavedNumberInput
              id="working-days"
              value={s.defaultWorkingDays}
              onSave={(value) => save("defaultWorkingDays", "default_working_days", value)}
            />
          </SettingRow>
        </div>
      </DashboardCard>

      <DashboardCard title="Clocking in">
        <div>
          <SettingRow label="Late tolerance" hint="In minutes" htmlFor="late-tolerance">
            <SavedNumberInput
              id="late-tolerance"
              value={s.lateToleranceMinutes}
              onSave={(value) => save("lateToleranceMinutes", "late_tolerance_minutes", value)}
            />
          </SettingRow>
          <SettingRow label="Early clock-in window" hint="In minutes" htmlFor="early-clockin">
            <SavedNumberInput
              id="early-clockin"
              value={s.earlyClockInWindowMinutes}
              onSave={(value) =>
                save("earlyClockInWindowMinutes", "early_clock_in_window_minutes", value)
              }
            />
          </SettingRow>
          <SettingRow label="Block on public holidays" htmlFor="block-holiday">
            <Switch
              id="block-holiday"
              checked={s.blockOnHoliday}
              onCheckedChange={(value) => save("blockOnHoliday", "block_on_holiday", value)}
            />
          </SettingRow>
        </div>
      </DashboardCard>

      <DashboardCard title="Overtime and half days">
        <div>
          <SettingRow label="Allow overtime" htmlFor="allow-overtime">
            <Switch
              id="allow-overtime"
              checked={s.allowOvertime}
              onCheckedChange={(value) => save("allowOvertime", "allow_overtime", value)}
            />
          </SettingRow>
          {s.allowOvertime ? (
            <SettingRow label="Overtime rate" htmlFor="overtime-rate">
              <SavedNumberInput
                id="overtime-rate"
                value={s.overtimeRate}
                step="0.1"
                onSave={(value) => save("overtimeRate", "overtime_rate", value)}
              />
            </SettingRow>
          ) : null}
          <SettingRow label="Allow half days" htmlFor="allow-half-day">
            <Switch
              id="allow-half-day"
              checked={s.allowHalfDay}
              onCheckedChange={(value) => save("allowHalfDay", "allow_half_day", value)}
            />
          </SettingRow>
          {s.allowHalfDay ? (
            <SettingRow label="Half-day length" hint="In hours" htmlFor="half-day-duration">
              <SavedNumberInput
                id="half-day-duration"
                value={s.halfDayDuration}
                onSave={(value) => save("halfDayDuration", "half_day_duration", value)}
              />
            </SettingRow>
          ) : null}
        </div>
      </DashboardCard>
    </div>
  );
}

export function AttendanceSettingsView() {
  const { data, isPending, refetch } = useAttendanceSettingsQuery();

  return (
    <>
      <PageHeader
        title="Attendance settings"
        description="Set how attendance works for your company. Changes save automatically."
      />
      {isPending ? (
        <Skeleton className="h-[520px] max-w-[840px] rounded-[20px]" />
      ) : !data ? (
        <LoadError message="These settings didn’t load." onRetry={() => refetch()} />
      ) : (
        <SettingsForm initial={data} />
      )}
    </>
  );
}
