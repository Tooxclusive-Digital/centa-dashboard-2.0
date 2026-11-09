"use client";

import { useEffect, useState } from "react";

import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import { useApprovalProration, useSavePayrollSetting } from "../use-payroll-settings";

type Method = "calendar_days" | "working_days";

export default function ProrationSettings() {
  const { data, isPending, refetch } = useApprovalProration();
  const save = useSavePayrollSetting();

  const [enabled, setEnabled] = useState(false);
  const [method, setMethod] = useState<Method>("calendar_days");

  useEffect(() => {
    if (!data) return;
    setEnabled(Boolean(data.enableProration));
    setMethod(data.prorationMethod ?? "calendar_days");
  }, [data]);

  if (isPending) return <Skeleton className="h-[120px] max-w-[840px] rounded-2xl" />;
  if (!data) return <LoadError message="Proration settings didn’t load." onRetry={() => refetch()} />;

  return (
    <DashboardCard
      title="Proration"
      description="Pay part of a salary when someone joins or leaves mid-month."
      className="max-w-[840px]"
      action={
        <Switch
          aria-label="Enable proration"
          checked={enabled}
          onCheckedChange={(next) => {
            setEnabled(next);
            save("enable_proration", next, () => setEnabled(!next));
          }}
        />
      }
    >
      {enabled ? (
        <div>
          <SettingRow label="Calculate using" hint="Working days are Monday to Friday">
            <Select
              value={method}
              onValueChange={(value: Method) => {
                const previous = method;
                setMethod(value);
                save("proration_method", value, () => setMethod(previous));
              }}
            >
              <SelectTrigger className="w-[180px] shrink-0" aria-label="Proration method">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="calendar_days">Calendar days</SelectItem>
                <SelectItem value="working_days">Working days</SelectItem>
              </SelectContent>
            </Select>
          </SettingRow>
        </div>
      ) : null}
    </DashboardCard>
  );
}
