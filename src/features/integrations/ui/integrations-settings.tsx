"use client";

import { useState } from "react";
import { isAxiosError } from "axios";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import { Skeleton } from "@/shared/ui/dashboard-card";
import EmptyState from "@/shared/ui/empty-state";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { hasPermission } from "@/shared/utils/has-permission";

import { useIntegrationsCatalog, type CalendarProvider, type IntegrationsCatalog } from "../api";
import { MATCH_PATH } from "../salescenta/api";
import { SalesCentaSheet } from "../salescenta/ui/salescenta-sheet";
import { useConnectResult } from "../use-connect";
import type { IntegrationKey } from "./brand";
import { CalendarSheet } from "./calendar-sheet";
import { FeedsSheet } from "./feeds-sheet";
import { IntegrationTile, peopleLine, type TileState } from "./parts";
import { SlackSheet } from "./slack-sheet";
import { WorkspaceSheet } from "./workspace-sheet";

const soon = (catalog: IntegrationsCatalog, key: IntegrationKey) =>
  Boolean(catalog.comingSoon?.includes(key));

function calendarState(catalog: IntegrationsCatalog, provider: CalendarProvider): TileState {
  if (soon(catalog, provider)) return "soon";
  if (!catalog.available[provider]) return "unavailable";
  const { enabled, providers } = catalog.settings.calendar;
  if (!enabled || !providers[provider]) return "off";
  return catalog.people[provider].needsAttention ? "attention" : "on";
}

function slackState(catalog: IntegrationsCatalog): TileState {
  if (soon(catalog, "slack")) return "soon";
  if (!catalog.available.slack) return "unavailable";
  if (!catalog.slack) return "off";
  return catalog.slack.status === "active" && catalog.settings.slack.channelId ? "on" : "attention";
}

function salescentaState(catalog: IntegrationsCatalog): TileState {
  if (soon(catalog, "salescenta")) return "soon";
  if (!catalog.available.salescenta) return "unavailable";
  if (!catalog.salescenta) return "off";
  return catalog.salescenta.status === "active" ? "on" : "attention";
}

function feedsState(catalog: IntegrationsCatalog): TileState {
  if (soon(catalog, "calendar_feeds")) return "soon";
  if (!catalog.available.calendar_feeds) return "unavailable";
  return catalog.settings.calendar_feeds.enabled ? "on" : "off";
}

function workspaceState(catalog: IntegrationsCatalog): TileState {
  if (soon(catalog, "google_workspace")) return "soon";
  if (!catalog.available.google_workspace) return "unavailable";
  const workspace = catalog.settings.google_workspace;
  if (!workspace.verifiedAt) return workspace.domain ? "attention" : "off";
  return workspace.outOfOffice ? "on" : "off";
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold text-ink-2">{title}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  );
}

/** Settings > Integrations: everything CentaHR connects to, for the company. */
export function IntegrationsSettings() {
  const router = useRouter();
  // Connected in this tab (new tab blocked): SalesCenta goes on to matching.
  useConnectResult({
    onConnected: (provider) => {
      if (provider === "salescenta") router.push(MATCH_PATH);
    },
  });
  const { data: session } = useSession();
  const permissions = (session?.permissions ?? []) as string[];
  const catalog = useIntegrationsCatalog();
  const canManage = catalog.data?.canManage ?? hasPermission(permissions, ["integrations.manage"]);
  const [open, setOpen] = useState<IntegrationKey | null>(null);
  const sheet = (key: IntegrationKey) => ({
    open: open === key,
    onOpenChange: (next: boolean) => setOpen(next ? key : null),
  });

  if (catalog.isPending) {
    return (
      <>
        <PageHeader title="Integrations" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[188px] rounded-[20px]" />
          ))}
        </div>
      </>
    );
  }

  if (!catalog.data) {
    const forbidden = isAxiosError(catalog.error) && catalog.error.response?.status === 403;
    return (
      <>
        <PageHeader title="Integrations" />
        {forbidden ? (
          <EmptyState
            title="Only admins and HR manage integrations"
            description="You can connect your own calendar from your profile."
            actionLabel="Go to your profile"
            actionHref="/dashboard/settings/profile"
          />
        ) : (
          <LoadError message="Integrations didn’t load." onRetry={() => catalog.refetch()} />
        )}
      </>
    );
  }

  const data = catalog.data;
  const states = {
    google_calendar: calendarState(data, "google_calendar"),
    microsoft_calendar: calendarState(data, "microsoft_calendar"),
    slack: slackState(data),
    salescenta: salescentaState(data),
    calendar_feeds: feedsState(data),
    google_workspace: workspaceState(data),
  } satisfies Record<IntegrationKey, TileState>;

  return (
    <>
      <PageHeader title="Integrations" />
      <div className="flex max-w-[1120px] flex-col gap-8">
        <Section title="Calendars">
          <IntegrationTile
            integration="google_calendar"
            name="Google Calendar"
            summary="1-on-1s, interviews and leave on people’s own Google calendars, with Meet links."
            state={states.google_calendar}
            meta={
              states.google_calendar === "unavailable" || states.google_calendar === "soon"
                ? null
                : peopleLine(data.people.google_calendar)
            }
            onOpen={() => setOpen("google_calendar")}
          />
          <IntegrationTile
            integration="microsoft_calendar"
            name="Outlook Calendar"
            summary="The same for Outlook and Microsoft 365, with Teams links."
            state={states.microsoft_calendar}
            meta={
              states.microsoft_calendar === "unavailable" || states.microsoft_calendar === "soon"
                ? null
                : peopleLine(data.people.microsoft_calendar)
            }
            onOpen={() => setOpen("microsoft_calendar")}
          />
          <IntegrationTile
            integration="google_workspace"
            name="Google Workspace"
            summary="Out of office on everyone’s calendar for approved leave, connected or not."
            state={states.google_workspace}
            meta={
              states.google_workspace === "soon"
                ? null
                : data.settings.google_workspace.verifiedAt
                  ? data.settings.google_workspace.domain
                  : data.settings.google_workspace.domain
                    ? "Not verified yet"
                    : null
            }
            onOpen={() => setOpen("google_workspace")}
          />
          <IntegrationTile
            integration="calendar_feeds"
            name="Calendar links"
            summary="Who’s out, public holidays and shifts as links anyone can subscribe to."
            state={states.calendar_feeds}
            meta={data.settings.calendar_feeds.enabled ? "In everyone’s profile" : null}
            onOpen={() => setOpen("calendar_feeds")}
          />
        </Section>

        <Section title="Messaging">
          <IntegrationTile
            integration="slack"
            name="Slack"
            summary="Announcements and who’s out in a channel; notifications as direct messages."
            state={states.slack}
            meta={
              data.slack
                ? data.settings.slack.channelName
                  ? `${data.slack.accountLabel ?? "Slack"} · #${data.settings.slack.channelName}`
                  : "Choose a channel"
                : null
            }
            onOpen={() => setOpen("slack")}
          />
        </Section>

        <Section title="Sales">
          <IntegrationTile
            integration="salescenta"
            name="SalesCenta"
            summary="Hires get into your shop, POS and deals; leavers are switched off and their deals go to their manager."
            state={states.salescenta}
            meta={data.salescenta ? (data.salescenta.accountLabel ?? "Connected") : null}
            onOpen={() => setOpen("salescenta")}
          />
        </Section>
      </div>

      <CalendarSheet
        provider="google_calendar"
        catalog={data}
        state={states.google_calendar}
        canManage={canManage}
        {...sheet("google_calendar")}
      />
      <CalendarSheet
        provider="microsoft_calendar"
        catalog={data}
        state={states.microsoft_calendar}
        canManage={canManage}
        {...sheet("microsoft_calendar")}
      />
      <WorkspaceSheet catalog={data} state={states.google_workspace} canManage={canManage} {...sheet("google_workspace")} />
      <FeedsSheet catalog={data} state={states.calendar_feeds} canManage={canManage} {...sheet("calendar_feeds")} />
      <SlackSheet catalog={data} state={states.slack} canManage={canManage} {...sheet("slack")} />
      <SalesCentaSheet
        catalog={data}
        state={states.salescenta}
        canManage={canManage}
        {...sheet("salescenta")}
      />
    </>
  );
}
