"use client";

import { Button } from "@/shared/ui/button";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import {
  useMyIntegrations,
  useUpdateSettings,
  type CalendarFeature,
  type CalendarProvider,
  type IntegrationsCatalog,
} from "../api";
import { useConnect } from "../use-connect";
import { IntegrationSheet, Notice, peopleLine, SheetSection, type TileState } from "./parts";

const COPY: Record<CalendarProvider, { name: string; description: string; video: string }> = {
  google_calendar: {
    name: "Google Calendar",
    description:
      "People connect their own Google Calendar from their profile. CentaHR puts meetings and time off on it, and follows changes made there.",
    video: "Google Meet",
  },
  microsoft_calendar: {
    name: "Outlook Calendar",
    description:
      "People connect their own Outlook or Microsoft 365 calendar from their profile. CentaHR puts meetings and time off on it, and follows changes made there.",
    video: "Teams",
  },
};

export const FEATURE_COPY: Record<CalendarFeature, { label: string; hint: (video: string) => string }> = {
  oneOnOnes: {
    label: "1-on-1s",
    hint: (video) => `On the manager’s calendar with a ${video} link. The report is invited.`,
  },
  interviews: {
    label: "Interviews",
    hint: (video) =>
      `On the scheduler’s calendar. The candidate and interviewers are invited; video interviews get a ${video} link.`,
  },
  leave: {
    label: "Leave as out of office",
    hint: () => "Approved leave goes on the person’s own calendar and declines meetings in that time.",
  },
};

export function CalendarSheet({
  provider,
  catalog,
  state,
  canManage,
  open,
  onOpenChange,
}: {
  provider: CalendarProvider;
  catalog: IntegrationsCatalog;
  state: TileState;
  canManage: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const copy = COPY[provider];
  const calendar = catalog.settings.calendar;
  const update = useUpdateSettings("calendar");
  const mine = useMyIntegrations();
  const { connect, pending } = useConnect();
  const myCalendar = mine.data?.calendars.find((c) => c.provider === provider);
  const people = catalog.people[provider];

  return (
    <IntegrationSheet
      integration={provider}
      name={copy.name}
      description={copy.description}
      state={state}
      open={open}
      onOpenChange={onOpenChange}
    >
      {people.needsAttention ? (
        <Notice>
          {people.needsAttention === 1 ? "One person needs" : `${people.needsAttention} people need`} to
          reconnect. CentaHR has told them in the app.
        </Notice>
      ) : null}

      <SheetSection title="For your company" hint={peopleLine(people)}>
        <SettingRow
          label={`Let people connect ${copy.name}`}
          hint="Turning this off stops writing to these calendars. Events already there stay."
          htmlFor={`${provider}-allowed`}
        >
          <Switch
            id={`${provider}-allowed`}
            checked={calendar.enabled && calendar.providers[provider]}
            disabled={!canManage}
            onCheckedChange={(on) =>
              update.mutate(
                on
                  ? { enabled: true, providers: { [provider]: true } }
                  : { providers: { [provider]: false } },
              )
            }
          />
        </SettingRow>
      </SheetSection>

      <SheetSection title="Used for" hint="These apply to Google and Outlook calendars alike.">
        {(Object.keys(FEATURE_COPY) as CalendarFeature[]).map((feature) => (
          <SettingRow
            key={feature}
            label={FEATURE_COPY[feature].label}
            hint={FEATURE_COPY[feature].hint(copy.video)}
            htmlFor={`${provider}-${feature}`}
          >
            <Switch
              id={`${provider}-${feature}`}
              checked={calendar.features[feature]}
              disabled={!canManage || !calendar.enabled}
              onCheckedChange={(on) => update.mutate({ features: { [feature]: on } })}
            />
          </SettingRow>
        ))}
      </SheetSection>

      <SheetSection title="Your calendar">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-sm text-ink-2">
            {myCalendar?.connection
              ? myCalendar.connection.status === "active"
                ? `Connected as ${myCalendar.connection.accountLabel ?? "you"}`
                : "Needs reconnecting"
              : "Not connected"}
          </p>
          {myCalendar?.available && myCalendar.connection?.status !== "active" ? (
            <Button
              size="sm"
              variant="outline"
              isLoading={pending === provider}
              onClick={() => connect(provider)}
            >
              {myCalendar?.connection ? "Reconnect" : "Connect"}
            </Button>
          ) : null}
        </div>
      </SheetSection>
    </IntegrationSheet>
  );
}
