"use client";

import { useEffect, useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

export default function DefaultManagerSettings() {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [managerId, setManagerId] = useState<string | null>(null);

  const existing = useReport<{ defaultManager: string | null }>(
    ["existing-fallback-manager"],
    "/api/company-settings/default-manager",
  );
  const managers = useReport<{ id: string; name: string }[]>(
    ["fallback-managers"],
    "/api/employees/fallback-managers",
  );

  useEffect(() => {
    if (existing.data) setManagerId(existing.data.defaultManager);
  }, [existing.data]);

  if (existing.isPending || managers.isPending) {
    return <Skeleton className="h-[160px] max-w-[840px] rounded-[20px]" />;
  }
  if (!existing.data || !managers.data) {
    return (
      <LoadError
        message="This setting didn’t load."
        onRetry={() => {
          existing.refetch();
          managers.refetch();
        }}
      />
    );
  }

  const save = async (next: string) => {
    const previous = managerId;
    setManagerId(next);
    try {
      await axios.patch("/api/company-settings/default-manager", { key: "default_manager_id", value: next });
      toast({ title: "Setting saved", variant: "success" });
    } catch {
      setManagerId(previous);
      toast({ title: "That didn’t save. Try again.", variant: "destructive" });
    }
  };

  return (
    <DashboardCard
      title="Default manager"
      description="Approves for anyone without a line manager, and for imported employees with none."
      className="max-w-[840px]"
    >
      <Select value={managerId ?? ""} onValueChange={save}>
        <SelectTrigger aria-label="Default manager" className="max-w-sm">
          <SelectValue placeholder="Select a manager" />
        </SelectTrigger>
        <SelectContent>
          {managers.data.map((manager) => (
            <SelectItem key={manager.id} value={manager.id}>
              {manager.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </DashboardCard>
  );
}
