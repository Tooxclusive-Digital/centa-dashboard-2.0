"use client";

import { useEffect, useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

export default function TwoFactorAuthToggle() {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [enabled, setEnabled] = useState(false);
  const { data, isPending, refetch } = useReport<{ twoFactorAuth: boolean }>(
    ["two-factor-auth"],
    "/api/company-settings/two-factor-auth",
  );

  useEffect(() => {
    if (data) setEnabled(Boolean(data.twoFactorAuth));
  }, [data]);

  if (isPending) return <Skeleton className="h-[140px] max-w-[840px] rounded-[20px]" />;
  if (!data) return <LoadError message="This setting didn’t load." onRetry={() => refetch()} />;

  const toggle = async (next: boolean) => {
    setEnabled(next);
    try {
      await axios.patch("/api/company-settings/two-factor-auth", { key: "two_factor_auth", value: next });
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      setEnabled(!next);
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  };

  return (
    <DashboardCard title="Two-step sign-in" className="max-w-[840px]">
      <div>
        <SettingRow
          label="Require a code at sign-in"
          hint="Everyone gets a code by email as a second step when they sign in."
          htmlFor="two_factor_auth"
        >
          <Switch id="two_factor_auth" checked={enabled} onCheckedChange={toggle} />
        </SettingRow>
      </div>
    </DashboardCard>
  );
}
