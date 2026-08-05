"use client";

import { useState } from "react";
import { Switch } from "@/shared/ui/switch";
import { Label } from "@/shared/ui/label";
import { useSession } from "next-auth/react";
import { isAxiosError } from "@/lib/axios";
import { useToast } from "@/shared/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import Loading from "@/shared/ui/loading";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

export default function BirthdayAnnouncementsToggle() {
  const { data: session, status } = useSession();
  const axiosInstance = useAxiosAuth();
  const { toast } = useToast();
  const [enabled, setEnabled] = useState(false);

  async function fetchSetting() {
    try {
      const res = await axiosInstance.get(
        "/api/company-settings/birthday-announcements",
      );
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return null;
      }
    }
  }

  const { isLoading, isError } = useQuery({
    queryKey: ["birthday-announcements"],
    queryFn: async () => {
      const data = await fetchSetting();
      setEnabled(!!data?.enabled);
      return data;
    },
    enabled: !!session?.backendTokens?.accessToken,
  });

  if (status === "loading" || isLoading) return <Loading />;
  if (isError) return <p>Error loading birthday announcement setting</p>;

  async function toggle() {
    const newValue = !enabled;
    setEnabled(newValue);

    try {
      await axiosInstance.patch(
        "/api/company-settings/birthday-announcements",
        { enabled: newValue },
      );

      toast({
        title: "Birthday announcements updated",
        description: newValue
          ? "A birthday announcement will be posted each morning."
          : "Birthday announcements are now off.",
        variant: "success",
      });
    } catch {
      setEnabled(!newValue);
      toast({
        title: "Failed to update birthday announcements",
        variant: "destructive",
      });
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center justify-between shadow-2xs p-4 border border-monzo-textSecondary rounded-lg">
        <Label className="text-lg font-semibold">Birthday Announcements</Label>
        <Switch
          id="announcements_birthday_enabled"
          checked={enabled}
          onCheckedChange={toggle}
        />
      </div>

      <section className="flex items-center space-x-4 mt-4">
        <div>
          <p className="text-md font-medium">
            Celebrate staff birthdays automatically
          </p>
          <p className="text-md text-muted-foreground">
            Each morning, CentaHR posts an announcement for employees
            celebrating a birthday that day, so colleagues can react and leave a
            comment. Everyone in the company receives the announcement by email
            and in-app notification.
          </p>
          <p className="text-md text-muted-foreground mt-2">
            Only employees with a date of birth on their profile are included.
            Ages are never shown or shared.
          </p>
        </div>
      </section>
    </div>
  );
}
