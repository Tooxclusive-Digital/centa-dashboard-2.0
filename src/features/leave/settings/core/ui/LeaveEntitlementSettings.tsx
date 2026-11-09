"use client";

import { useEffect, useState } from "react";

import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { Switch } from "@/shared/ui/switch";

import { useLeaveEntitlementSettings } from "../hooks/use-leave-entitlement-settings";
import { SavedNumberInput, SettingRow } from "@/shared/ui/setting-controls";

export default function LeaveEntitlementSettings() {
  const { toast } = useToast();
  const { data, isPending, refetch, updateSetting } = useLeaveEntitlementSettings();

  const [entitlement, setEntitlement] = useState(0);
  const [carryoverEnabled, setCarryoverEnabled] = useState(false);
  const [carryoverLimit, setCarryoverLimit] = useState(0);
  const [allowNegative, setAllowNegative] = useState(false);

  useEffect(() => {
    if (!data) return;
    setEntitlement(data.defaultAnnualEntitlement ?? 0);
    setCarryoverEnabled(data.allowCarryover ?? false);
    setCarryoverLimit(data.carryoverLimit ?? 0);
    setAllowNegative(data.allowNegativeBalance ?? false);
  }, [data]);

  if (isPending) return <Skeleton className="h-[240px] max-w-[840px] rounded-2xl" />;
  if (!data) return <LoadError message="Entitlement settings didn’t load." onRetry={() => refetch()} />;

  async function saveSetting(key: string, value: string | number | boolean) {
    try {
      await updateSetting(key, value);
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  }

  return (
    <DashboardCard title="Entitlement" className="max-w-[840px]">
      <div>
      <SettingRow label="Annual leave entitlement" hint="In days" htmlFor="annual-entitlement">
        <SavedNumberInput
          id="annual-entitlement"
          value={entitlement}
          onSave={(value) => {
            setEntitlement(value);
            saveSetting("default_annual_entitlement", value);
          }}
        />
      </SettingRow>
      <SettingRow label="Allow carryover of unused leave" htmlFor="allow-carryover">
        <Switch
          id="allow-carryover"
          checked={carryoverEnabled}
          onCheckedChange={(value) => {
            setCarryoverEnabled(value);
            saveSetting("allow_carryover", value);
          }}
        />
      </SettingRow>
      {carryoverEnabled ? (
        <SettingRow label="Carryover limit" hint="In days" htmlFor="carryover-limit">
          <SavedNumberInput
            id="carryover-limit"
            value={carryoverLimit}
            onSave={(value) => {
              setCarryoverLimit(value);
              saveSetting("carryover_limit", value);
            }}
          />
        </SettingRow>
      ) : null}
      <SettingRow label="Allow negative leave balance" htmlFor="allow-negative">
        <Switch
          id="allow-negative"
          checked={allowNegative}
          onCheckedChange={(value) => {
            setAllowNegative(value);
            saveSetting("allow_negative_balance", value);
          }}
        />
      </SettingRow>
      </div>
    </DashboardCard>
  );
}
