"use client";

import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { formatDistanceToNowStrict } from "date-fns";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { stripHtml, truncateWords } from "@/features/announcements/lib/text";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Avatars } from "@/shared/ui/avatars";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import { useShoutoutsFor } from "../api";
import { GiveShoutoutButton } from "./give-shoutout-dialog";
import { ValueChip } from "./post-parts";

/**
 * How often someone has been thanked in the feed, and for which values.
 * On someone else's profile it offers to thank them too.
 */
export function ShoutoutsCard({
  employeeId,
  name,
  selfService = false,
}: {
  employeeId: string;
  /** Their name, to thank them from here. */
  name?: string;
  /** Your own profile in the portal, where posts open in the portal. */
  selfService?: boolean;
}) {
  const { data: session } = useSession();
  const { data, isPending } = useShoutoutsFor(employeeId);
  const isMe = session?.employeeId === employeeId;
  const basePath = selfService ? "/ess/announcement" : "/dashboard/announcement";

  return (
    <DashboardCard
      title="Shoutouts"
      description={data?.total ? `${data.total} from colleagues` : undefined}
      action={
        !isMe && name ? (
          <GiveShoutoutButton recipient={{ id: employeeId, name }} size="sm" label="Thank them" />
        ) : undefined
      }
    >
      {isPending ? (
        <Skeleton className="h-[96px] rounded-2xl" />
      ) : !data?.total ? (
        <EmptyNote>
          {isMe
            ? "When a colleague thanks you in the feed, it shows here."
            : "No shoutouts yet. Thank them for something they did, and everyone sees it."}
        </EmptyNote>
      ) : (
        <div className="flex flex-col gap-4">
          {data.byValue.length ? (
            <div className="flex flex-wrap gap-1.5">
              {data.byValue.map((value) => (
                <ValueChip key={value.id} name={`${value.name} · ${value.count}`} />
              ))}
            </div>
          ) : null}
          <ul className="flex flex-col">
            {data.recent.map((post) => (
              <li
                key={post.id}
                className="relative flex items-start gap-3 border-t border-line-faint py-3 first:border-t-0 first:pt-0 last:pb-0"
              >
                <Avatars name={post.createdBy} src={post.avatarUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] text-ink-3">
                    <span className="font-semibold capitalize text-ink">{post.createdBy}</span>
                    {post.publishedAt
                      ? ` · ${formatDistanceToNowStrict(new Date(post.publishedAt), { addSuffix: true })}`
                      : null}
                  </p>
                  <Link
                    href={`${basePath}/${post.id}`}
                    className={cn(
                      "mt-0.5 block rounded-sm text-sm leading-relaxed text-ink-2 no-underline after:absolute after:inset-0 hover:text-primary",
                      focusRing,
                    )}
                  >
                    {truncateWords(stripHtml(post.body), 30)}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </DashboardCard>
  );
}

/** Your own say over whether the feed and Home mention your birthday. */
export function BirthdayPrivacyCard() {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const { data, isPending } = useQuery<{ hideBirthday: boolean }>({
    queryKey: ["feed-me"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => (await axios.get("/api/feed/me")).data.data,
  });
  const show = !data?.hideBirthday;

  // The switch moves at once; it moves back if the save fails.
  const toggle = async (next: boolean) => {
    const set = (on: boolean) => queryClient.setQueryData(["feed-me"], { hideBirthday: !on });
    set(next);
    try {
      const res = await axios.patch("/api/feed/me", { hideBirthday: !next });
      queryClient.setQueryData(["feed-me"], res.data.data);
      toast.success(next ? "Your birthday will be celebrated" : "Your birthday is private");
    } catch (error) {
      set(!next);
      toast.error(extractErrorMessage(error) || "That didn’t save. Try again.");
    }
  };

  return (
    <DashboardCard title="Privacy">
      {isPending ? (
        <Skeleton className="h-[56px] rounded-2xl" />
      ) : (
        <div>
          <SettingRow
            label="Celebrate my birthday"
            hint="Shows your birthday, never your age, in the feed, on Home and to your team. Turn it off to keep it private."
            htmlFor="feed_show_birthday"
          >
            <Switch id="feed_show_birthday" checked={show} onCheckedChange={toggle} />
          </SettingRow>
        </div>
      )}
    </DashboardCard>
  );
}
