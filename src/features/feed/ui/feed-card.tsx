"use client";

import Link from "next/link";
import { formatDistanceToNowStrict } from "date-fns";

import { cn } from "@/lib/utils";
import { useBlockedIds } from "@/features/chat/safety";
import { Avatars } from "@/shared/ui/avatars";
import { CardLink, Skeleton } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";

import { fromBlocked, kindOf, useLatestPosts } from "../api";
import { GiveShoutoutButton } from "./give-shoutout-dialog";
import { KindBadge } from "./post-parts";

/**
 * The newest posts on Home: news, shoutouts and celebrations, with a way
 * to thank someone without leaving the page.
 */
export function FeedCard({
  basePath = "/dashboard/announcement",
  compact = false,
  shoutoutButton = true,
  className,
}: {
  /** Where the feed and its posts open. */
  basePath?: string;
  /** Two posts instead of four, to share a column with another card. */
  compact?: boolean;
  /** Off where the page already has the shoutout form. */
  shoutoutButton?: boolean;
  className?: string;
}) {
  const count = compact ? 2 : 4;
  const { data, isPending } = useLatestPosts(count);
  const blockedIds = useBlockedIds();
  const posts = (data ?? []).filter((post) => !fromBlocked(post, blockedIds));

  return (
    <section
      aria-labelledby="home-feed"
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-[20px] border border-line-soft bg-white px-5 py-4 max-sm:px-[18px]",
        !compact && "flex-[1_1_320px] gap-4 px-6 py-[22px]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="home-feed" className="text-base font-semibold text-ink">
          Feed
        </h2>
        {shoutoutButton ? <GiveShoutoutButton size="sm" /> : null}
      </div>

      {isPending ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-9 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : posts.length ? (
        <ul className="flex flex-col">
          {posts.map((post) => {
            const kind = kindOf(post);
            // A celebration or shoutout shows who it's about.
            const face = kind !== "announcement" && post.subject ? post.subject : null;
            return (
              <li
                key={post.id}
                className="relative flex items-start gap-3 border-t border-line-faint py-3 first:border-t-0 first:pt-0 last:pb-0"
              >
                <Avatars
                  name={face?.name ?? post.createdBy}
                  src={face ? face.avatarUrl : post.avatarUrl}
                  size="sm"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    href={`${basePath}/${post.id}`}
                    className={cn(
                      "line-clamp-2 rounded-sm text-[14.5px] font-semibold leading-snug text-ink no-underline after:absolute after:inset-0 hover:text-primary",
                      focusRing,
                    )}
                  >
                    {post.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-3">
                    <KindBadge post={post} className="px-2 py-0 text-[12px]" />
                    {post.publishedAt ? (
                      <span>{formatDistanceToNowStrict(new Date(post.publishedAt), { addSuffix: true })}</span>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-col gap-1">
          <span className="text-[15px] font-semibold text-ink">Nothing new yet</span>
          <span className="text-[13px] text-ink-3">
            News, shoutouts and celebrations will show up here.
          </span>
        </div>
      )}

      <CardLink href={basePath} className="mt-auto w-fit">
        View feed
      </CardLink>
    </section>
  );
}
