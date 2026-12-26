"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { isAxiosError } from "@/lib/axios";
import pusherClient from "@/lib/pusher";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { focusRing } from "@/shared/ui/focus-ring";
import { BellIcon, CheckIcon } from "@/shared/ui/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { FilterPills } from "@/shared/ui/filter-pills";

interface Notification {
  id: number;
  message: string;
  url: string;
  read: boolean;
}

type Filter = "all" | "unread";

export function NotificationsPopover() {
  const axiosInstance = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const { data: fetched } = useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      try {
        const res = await axiosInstance.get("/api/my-notifications");
        return res.data.data;
      } catch (error) {
        if (isAxiosError(error) && error.response) return [];
        throw error;
      }
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  useEffect(() => {
    if (fetched) setNotifications(fetched);
  }, [fetched]);

  // The channel only says there's something new; what you see comes from the API.
  const companyId = session?.user?.companyId;
  const employeeId = session?.employeeId;
  useEffect(() => {
    const names = [
      companyId && `company-${companyId}`,
      employeeId && `employee-${employeeId}`,
    ].filter((name): name is string => Boolean(name));
    const refresh = () =>
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    for (const name of names) {
      pusherClient.subscribe(name).bind("notifications-changed", refresh);
    }
    return () => {
      for (const name of names) pusherClient.unsubscribe(name);
    };
  }, [companyId, employeeId, queryClient]);

  const markAsRead = async (id: number) => {
    try {
      await axiosInstance.put(`/api/mark-as-read/${id}`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
      );
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    } catch (error) {
      console.error(error);
    }
  };

  const unread = notifications.filter((n) => !n.read);
  const shown = filter === "unread" ? unread : notifications;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={
            unread.length
              ? `Notifications, ${unread.length} unread`
              : "Notifications"
          }
          className={cn(
            "relative flex size-10 cursor-pointer items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-tint-strong hover:text-ink",
            focusRing,
          )}
        >
          <BellIcon className="size-[21px]" />
          {unread.length ? (
            <span
              aria-hidden="true"
              className="absolute right-[11px] top-[10px] size-[9px] rounded-full bg-coral ring-2 ring-white"
            />
          ) : null}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="flex w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden rounded-[20px] border border-line-soft bg-white p-0 text-ink shadow-[0_16px_40px_rgba(20,33,43,0.12)]"
      >
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-[18px]">
          <h2 className="font-display text-xl font-semibold tracking-[-0.01em]">
            Notifications
          </h2>
          {unread.length ? (
            <button
              type="button"
              onClick={() => Promise.all(unread.map((n) => markAsRead(n.id)))}
              className={cn(
                "h-9 cursor-pointer rounded-lg px-2 text-[13.5px] font-semibold text-primary hover:bg-primary-soft",
                focusRing,
              )}
            >
              Mark all as read
            </button>
          ) : null}
        </div>

        <div className="border-b border-line-faint px-5 pb-3">
          <FilterPills
            value={filter}
            onChange={setFilter}
            label="Filter notifications"
            options={[
              { value: "all", label: "All" },
              { value: "unread", label: "Unread", count: unread.length || undefined },
            ]}
          />
        </div>

        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-xl bg-success-soft text-success-ink">
              <CheckIcon strokeWidth={2.2} />
            </span>
            <p className="text-[15px] font-semibold">You’re all caught up</p>
            <p className="text-sm text-ink-3">
              {filter === "unread"
                ? "No unread notifications."
                : "New activity will show up here."}
            </p>
          </div>
        ) : (
          <ul className="max-h-[min(480px,60vh)] overflow-y-auto">
            {shown.map((n) => (
              <li key={n.id} className="border-b border-line-faint last:border-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!n.read) markAsRead(n.id);
                    setTimeout(() => {
                      window.location.href = n.url;
                    }, 100);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer gap-3 px-5 py-3.5 text-left transition-colors hover:bg-tint",
                    focusRing,
                    !n.read && "bg-subtle",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex size-[38px] shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
                  >
                    <BellIcon className="size-[19px]" />
                  </span>
                  <span
                    className={cn(
                      "flex-1 text-sm leading-[1.45]",
                      n.read ? "text-ink-2" : "font-medium text-ink",
                    )}
                  >
                    {n.message}
                  </span>
                  {!n.read ? (
                    <span
                      role="img"
                      aria-label="Unread"
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-coral"
                    />
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
