"use client";

import { useEffect, useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

export default function BirthdayAnnouncementsToggle() {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [enabled, setEnabled] = useState(false);
  const { data, isPending, refetch } = useReport<{ enabled: boolean }>(
    ["birthday-announcements"],
    "/api/company-settings/birthday-announcements",
  );

  useEffect(() => {
    if (data) setEnabled(Boolean(data.enabled));
  }, [data]);

  if (isPending) return <Skeleton className="h-[160px] max-w-[840px] rounded-[20px]" />;
  if (!data) return <LoadError message="This setting didn’t load." onRetry={() => refetch()} />;

  const toggle = async (next: boolean) => {
    setEnabled(next);
    try {
      await axios.patch("/api/company-settings/birthday-announcements", { enabled: next });
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      setEnabled(!next);
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  };

  return (
    <DashboardCard title="Automatic announcements" className="max-w-[840px]">
      <div>
        <SettingRow
          label="Birthday announcements"
          hint="Each morning, post an announcement for anyone with a birthday that day. Everyone is notified by email and in the app. Only people with a date of birth on their profile are included, and ages are never shown."
          htmlFor="announcements_birthday_enabled"
        >
          <Switch id="announcements_birthday_enabled" checked={enabled} onCheckedChange={toggle} />
        </SettingRow>
      </div>
    </DashboardCard>
  );
}
