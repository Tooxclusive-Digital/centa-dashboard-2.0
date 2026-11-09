"use client";

import * as React from "react";
import { useState } from "react";

import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Switch } from "@/shared/ui/switch";

import { useAttendanceSettingsQuery } from "../hooks/use-attendance-settings-query";
import { useDebouncedSetting } from "../hooks/use-debounced-setting";
import { useUpdateAttendanceSetting } from "../hooks/use-update-attendance-setting";
import type { AttendanceSettings } from "../types/attendance-settings.type";

function SwitchRow({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-6">
      <div className="min-w-0">
        <Label htmlFor={id} className="cursor-pointer text-sm font-semibold text-ink">
          {label}
        </Label>
        {description ? <p className="mt-0.5 text-[13px] text-ink-3">{description}</p> : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function Field({
  id,
  label,
  ...props
}: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-sm font-medium text-ink-2">
        {label}
      </Label>
      <Input id={id} {...props} />
    </div>
  );
}

function SettingsForm({ initial }: { initial: AttendanceSettings }) {
  const [s, setS] = useState(initial);
  const { runDebounced } = useDebouncedSetting();
  const { updateAttendanceSetting } = useUpdateAttendanceSetting();

  const saveNow = <K extends keyof AttendanceSettings>(
    field: K,
    apiKey: string,
    value: AttendanceSettings[K],
  ) => {
    setS((prev) => ({ ...prev, [field]: value }));
    updateAttendanceSetting(apiKey, value);
  };

  const saveSoon = <K extends keyof AttendanceSettings>(
    field: K,
    apiKey: string,
    value: AttendanceSettings[K],
  ) => {
    setS((prev) => ({ ...prev, [field]: value }));
    runDebounced(apiKey, () => updateAttendanceSetting(apiKey, value));
  };

  return (
    <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
      <DashboardCard title="Working hours">
        <SwitchRow
          id="use-shifts"
          label="Use shifts"
          description="Time people against their rostered shift. The hours below apply when they have none."
          checked={s.useShifts}
          onChange={(value) => saveNow("useShifts", "use_shifts", value)}
        />
        <div className="grid grid-cols-1 gap-4 border-t border-[#EEF1F3] pt-5 sm:grid-cols-2">
          <Field
            id="start-time"
            label="Default start time"
            type="time"
            value={s.defaultStartTime}
            onChange={(e) => saveSoon("defaultStartTime", "default_start_time", e.target.value)}
          />
          <Field
            id="end-time"
            label="Default end time"
            type="time"
            value={s.defaultEndTime}
            onChange={(e) => saveSoon("defaultEndTime", "default_end_time", e.target.value)}
          />
          <Field
            id="working-days"
            label="Default working days"
            type="number"
            min={0}
            value={s.defaultWorkingDays}
            onChange={(e) =>
              saveSoon("defaultWorkingDays", "default_working_days", Number(e.target.value))
            }
          />
        </div>
      </DashboardCard>

      <DashboardCard title="Clocking in">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field
            id="late-tolerance"
            label="Late tolerance (minutes)"
            type="number"
            min={0}
            value={s.lateToleranceMinutes}
            onChange={(e) =>
              saveSoon("lateToleranceMinutes", "late_tolerance_minutes", Number(e.target.value))
            }
          />
          <Field
            id="early-clockin"
            label="Early clock-in window (minutes)"
            type="number"
            min={0}
            value={s.earlyClockInWindowMinutes}
            onChange={(e) =>
              saveSoon(
                "earlyClockInWindowMinutes",
                "early_clock_in_window_minutes",
                Number(e.target.value),
              )
            }
          />
        </div>
        <div className="border-t border-[#EEF1F3] pt-5">
          <SwitchRow
            id="block-holiday"
            label="Block on public holidays"
            checked={s.blockOnHoliday}
            onChange={(value) => saveNow("blockOnHoliday", "block_on_holiday", value)}
          />
        </div>
      </DashboardCard>

      <DashboardCard title="Overtime and half days">
        <SwitchRow
          id="allow-overtime"
          label="Allow overtime"
          checked={s.allowOvertime}
          onChange={(value) => saveNow("allowOvertime", "allow_overtime", value)}
        />
        {s.allowOvertime ? (
          <div className="max-w-[320px]">
            <Field
              id="overtime-rate"
              label="Overtime rate"
              type="number"
              min={0}
              step="0.1"
              value={s.overtimeRate}
              onChange={(e) => saveSoon("overtimeRate", "overtime_rate", Number(e.target.value))}
            />
          </div>
        ) : null}

        <div className="border-t border-[#EEF1F3] pt-5">
          <SwitchRow
            id="allow-half-day"
            label="Allow half days"
            checked={s.allowHalfDay}
            onChange={(value) => saveNow("allowHalfDay", "allow_half_day", value)}
          />
        </div>
        {s.allowHalfDay ? (
          <div className="max-w-[320px]">
            <Field
              id="half-day-duration"
              label="Half-day length (hours)"
              type="number"
              min={0}
              value={s.halfDayDuration}
              onChange={(e) =>
                saveSoon("halfDayDuration", "half_day_duration", Number(e.target.value))
              }
            />
          </div>
        ) : null}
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
