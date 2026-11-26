"use client";

import { useEffect, useState } from "react";

import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { Switch } from "@/shared/ui/switch";

import {
  LeaveNotificationSettingsData,
  useLeaveNotificationSettings,
} from "../hooks/use-leave-notification-settings";
import { SavedListInput, SettingRow } from "@/shared/ui/setting-controls";

const TOGGLES: { key: keyof LeaveNotificationSettingsData; label: string }[] = [
  { key: "notifyHr", label: "Notify HR" },
  { key: "notifyApprover", label: "Notify approver" },
  { key: "notifyLineManager", label: "Notify line manager" },
  { key: "notifyEmployeeOnDecision", label: "Notify employee when approved or rejected" },
];

export default function LeaveNotificationSettings() {
  const { toast } = useToast();
  const { data, isPending, refetch, updateNotifications } = useLeaveNotificationSettings();

  const [notifications, setNotifications] = useState<LeaveNotificationSettingsData>({
    notifyHr: false,
    notifyApprover: false,
    notifyLineManager: false,
    notifyEmployeeOnDecision: false,
    notificationCcRoles: [],
    notificationChannels: [],
  });

  useEffect(() => {
    if (data?.notifications) setNotifications(data.notifications);
  }, [data]);

  if (isPending) return <Skeleton className="h-[240px] max-w-[840px] rounded-2xl" />;
  if (!data) return <LoadError message="Notification settings didn’t load." onRetry={() => refetch()} />;

  async function saveChange(update: Partial<LeaveNotificationSettingsData>) {
    const next = { ...notifications, ...update };
    setNotifications(next);
    try {
      await updateNotifications(next);
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  }

  return (
    <DashboardCard title="Notifications" className="max-w-[840px]">
      <div>
      {TOGGLES.map((toggle) => (
        <SettingRow key={toggle.key} label={toggle.label} htmlFor={toggle.key}>
          <Switch
            id={toggle.key}
            checked={Boolean(notifications[toggle.key])}
            onCheckedChange={(value) => saveChange({ [toggle.key]: value })}
          />
        </SettingRow>
      ))}
      <div className="border-t border-line-faint py-3.5">
        <Label htmlFor="channels" className="text-sm font-medium text-ink">
          Channels
        </Label>
        <p className="mb-2 mt-0.5 text-[13px] text-ink-3">Separate with commas</p>
        <SavedListInput
          id="channels"
          value={notifications.notificationChannels}
          onSave={(notificationChannels) => saveChange({ notificationChannels })}
        />
      </div>
      <div className="border-t border-line-faint pt-3.5">
        <Label htmlFor="cc-roles" className="text-sm font-medium text-ink">
          CC roles
        </Label>
        <p className="mb-2 mt-0.5 text-[13px] text-ink-3">Separate with commas</p>
        <SavedListInput
          id="cc-roles"
          value={notifications.notificationCcRoles}
          onSave={(notificationCcRoles) => saveChange({ notificationCcRoles })}
        />
      </div>
      </div>
    </DashboardCard>
  );
}
