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

  // Live updates for the whole company channel.
  useEffect(() => {
    const companyId = session?.user?.companyId;
    if (!companyId) return;
    const channelName = `company-${companyId}`;
    const channel = pusherClient.subscribe(channelName);
    channel.bind("new-notification", (data: Notification) => {
      setNotifications((prev) => [data, ...prev]);
    });
    return () => {
      pusherClient.unsubscribe(channelName);
    };
  }, [session?.user?.companyId]);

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
            "relative flex size-11 cursor-pointer items-center justify-center rounded-xl text-ink-2 transition-colors hover:bg-[#E9EDF0] hover:text-ink",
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

        <div
          role="tablist"
          aria-label="Filter notifications"
          className="flex gap-1.5 border-b border-[#EEF1F3] px-5 pb-3"
        >
          {(["all", "unread"] as const).map((value) => {
            const selected = filter === value;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setFilter(value)}
                className={cn(
                  "flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors",
                  focusRing,
                  selected
                    ? "bg-ink text-white"
                    : "bg-[#F1F3F5] text-ink-2 hover:text-ink",
                )}
              >
                {value === "all" ? "All" : "Unread"}
                {value === "unread" && unread.length ? (
                  <span className="rounded-full bg-coral px-1.5 text-[11.5px] leading-[18px] text-white">
                    {unread.length}
                  </span>
                ) : null}
              </button>
            );
          })}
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
              <li key={n.id} className="border-b border-[#EEF1F3] last:border-0">
                <button
                  type="button"
                  onClick={() => {
                    if (!n.read) markAsRead(n.id);
                    setTimeout(() => {
                      window.location.href = n.url;
                    }, 100);
                  }}
                  className={cn(
                    "flex w-full cursor-pointer gap-3 px-5 py-3.5 text-left transition-colors hover:bg-[#F3F6F8]",
                    focusRing,
                    !n.read && "bg-[#F7FBFB]",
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
