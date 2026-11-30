"use client";

import { Suspense, useState } from "react";
import { FiCheck, FiCopy } from "react-icons/fi";

import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { SettingRow } from "@/shared/ui/setting-controls";
import { StatusBadge } from "@/shared/ui/status-badge";
import { Switch } from "@/shared/ui/switch";

import {
  useDisconnectCalendar,
  useMyIntegrations,
  useResetFeed,
  useSlackDirectMessages,
  type CalendarFeature,
  type FeedLink,
  type MyIntegrations,
} from "../api";
import { useConnect, useConnectResult } from "../use-connect";
import { BrandMark } from "./brand";
import { FEED_COPY } from "./feeds-sheet";

const USES: Record<CalendarFeature, string> = {
  oneOnOnes: "1-on-1s you lead",
  interviews: "interviews you schedule",
  leave: "your approved leave, as out of office",
};

function usedFor(features: MyIntegrations["features"]) {
  if (!features) return null;
  const on = (Object.keys(USES) as CalendarFeature[]).filter((f) => features[f]).map((f) => USES[f]);
  if (!on.length) return null;
  const list = on.length === 1 ? on[0] : `${on.slice(0, -1).join(", ")} and ${on[on.length - 1]}`;
  return `CentaHR adds ${list} to your calendar, and follows changes you make there.`;
}

function ConnectedCalendars({ data }: { data: MyIntegrations }) {
  const { connect, pending } = useConnect();
  const disconnect = useDisconnectCalendar();
  const offered = data.calendars.filter((c) => c.available || c.comingSoon || c.connection);
  const live = data.calendars.some((c) => c.available && !c.comingSoon);
  const description = live
    ? usedFor(data.features)
    : data.calendars.some((c) => c.comingSoon)
      ? "Coming soon: your 1-on-1s, interviews and leave on your own calendar."
      : null;

  return (
    <DashboardCard title="Connected calendars" description={description ?? undefined}>
      {offered.length === 0 ? (
        <p className="text-sm text-ink-3">
          Your company hasn’t turned on calendar connections yet.
        </p>
      ) : (
        <ul className="flex flex-col">
          {offered.map((calendar) => {
            const connection = calendar.connection;
            const soon = Boolean(calendar.comingSoon);
            const broken = !soon && connection?.status === "needs_reconnect";
            return (
              <li
                key={calendar.provider}
                className="flex flex-wrap items-center gap-3 border-t border-line-faint py-3.5 first:border-t-0 first:pt-0 last:pb-0"
              >
                <BrandMark integration={calendar.provider} size="sm" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium text-ink">{calendar.name}</span>
                  <span className="truncate text-[13px] text-ink-3">
                    {soon
                      ? connection
                        ? `${connection.accountLabel ?? "Connected"} · paused until it’s available`
                        : "Not available yet"
                      : connection
                        ? broken
                          ? "CentaHR can’t reach it any more. Reconnect to keep it in sync."
                          : connection.accountLabel
                        : "Not connected"}
                  </span>
                </div>
                {soon ? <StatusBadge status="upcoming" label="Coming soon" /> : null}
                {connection && !broken && !soon ? <StatusBadge status="active" label="Connected" /> : null}
                {broken ? <StatusBadge status="overdue" label="Reconnect" /> : null}
                <div className="flex gap-2">
                  {(!connection || broken) && calendar.available && !soon ? (
                    <Button
                      size="sm"
                      variant={broken ? "default" : "outline"}
                      isLoading={pending === calendar.provider}
                      onClick={() => connect(calendar.provider)}
                    >
                      {broken ? "Reconnect" : "Connect"}
                    </Button>
                  ) : null}
                  {connection ? (
                    <ConfirmDialog
                      title={`Disconnect ${calendar.name}?`}
                      description="CentaHR stops adding to this calendar and following changes made there. Events already on it stay."
                      confirmLabel="Disconnect"
                      onConfirm={async () => {
                        await disconnect.mutateAsync(calendar.provider);
                      }}
                      trigger={
                        <Button size="sm" variant="ghost">
                          Disconnect
                        </Button>
                      }
                    />
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardCard>
  );
}

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={async () => {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      }}
    >
      {copied ? <FiCheck /> : <FiCopy />}
      {copied ? "Copied" : "Copy link"}
    </Button>
  );
}

function FeedRow({ feed }: { feed: FeedLink }) {
  const reset = useResetFeed();
  return (
    <li className="flex flex-col gap-2.5 border-t border-line-faint py-3.5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-col">
        <span className="text-sm font-medium text-ink">{feed.name}</span>
        <span className="text-[13px] text-ink-3">{FEED_COPY[feed.kind].hint}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" asChild>
          <a href={feed.googleUrl} target="_blank" rel="noreferrer">
            Add to Google
          </a>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <a href={feed.outlookUrl} target="_blank" rel="noreferrer">
            Add to Outlook
          </a>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <a href={feed.webcalUrl}>Apple Calendar</a>
        </Button>
        <CopyLink url={feed.url} />
        <ConfirmDialog
          title={`Reset your ${feed.name.toLowerCase()} link?`}
          description="The old link stops working at once, so any calendar using it stops updating. You’ll need to add the new link."
          confirmLabel="Reset link"
          onConfirm={async () => {
            await reset.mutateAsync(feed.kind);
          }}
          trigger={
            <Button size="sm" variant="ghost">
              Reset
            </Button>
          }
        />
      </div>
    </li>
  );
}

function CalendarLinks({ feeds }: { feeds: FeedLink[] }) {
  return (
    <DashboardCard
      title="Calendar links"
      description="Add these to any calendar app. They update on their own every few hours. Keep them private: anyone with a link can see that calendar."
    >
      <ul className="flex flex-col">
        {feeds.map((feed) => (
          <FeedRow key={feed.kind} feed={feed} />
        ))}
      </ul>
    </DashboardCard>
  );
}

function SlackMessages({ on }: { on: boolean }) {
  const save = useSlackDirectMessages();
  return (
    <DashboardCard title="Slack">
      <div>
        <SettingRow
          label="My notifications in Slack"
          hint="Approvals, leave decisions, 1-on-1s and more, as direct messages from the CentaHR app."
          htmlFor="slack-mine"
        >
          <Switch id="slack-mine" checked={on} onCheckedChange={(next) => save.mutate(next)} />
        </SettingRow>
      </div>
    </DashboardCard>
  );
}

/** A person's own connections, for their profile (dashboard and portal). */
export function MyConnections({ className }: { className?: string }) {
  return (
    <Suspense fallback={<Skeleton className="h-[220px] rounded-[20px]" />}>
      <Connections className={className} />
    </Suspense>
  );
}

function Connections({ className }: { className?: string }) {
  useConnectResult();
  const mine = useMyIntegrations();

  if (mine.isPending) return <Skeleton className="h-[220px] rounded-[20px]" />;
  if (!Array.isArray(mine.data?.calendars)) {
    return <LoadError message="Your connections didn’t load." onRetry={() => mine.refetch()} />;
  }
  const data = mine.data!;
  return (
    <div className={className ?? "flex flex-col gap-4 sm:gap-5"}>
      <ConnectedCalendars data={data} />
      {data.feeds.length ? <CalendarLinks feeds={data.feeds} /> : null}
      {data.slack.connected && data.slack.directMessagesOn ? <SlackMessages on={data.slack.mine} /> : null}
    </div>
  );
}
