"use client";

import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import { useUpdateSettings, type FeedKind, type IntegrationsCatalog } from "../api";
import { IntegrationSheet, SheetSection, type TileState } from "./parts";

export const FEED_COPY: Record<FeedKind, { label: string; hint: string }> = {
  whos_out: {
    label: "Who’s out",
    hint: "Approved leave of the people each person can already see in CentaHR.",
  },
  holidays: { label: "Public holidays", hint: "The holidays your company observes." },
  my_shifts: { label: "My shifts", hint: "Each person’s own rota." },
};

export function FeedsSheet({
  catalog,
  state,
  canManage,
  open,
  onOpenChange,
}: {
  catalog: IntegrationsCatalog;
  state: TileState;
  canManage: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const feeds = catalog.settings.calendar_feeds;
  const update = useUpdateSettings("calendar_feeds");

  return (
    <IntegrationSheet
      integration="calendar_feeds"
      name="Calendar links"
      description="Private links anyone can add to Google, Outlook or Apple Calendar. No sign-in needed, and they update on their own every few hours."
      state={state}
      open={open}
      onOpenChange={onOpenChange}
    >
      <SheetSection
        title="For your company"
        hint="Anyone with a link can see that calendar, so each person can reset theirs from their profile."
      >
        <SettingRow label="Offer calendar links" htmlFor="feeds-enabled">
          <Switch
            id="feeds-enabled"
            checked={feeds.enabled}
            disabled={!canManage}
            onCheckedChange={(on) => update.mutate({ enabled: on })}
          />
        </SettingRow>
      </SheetSection>

      <SheetSection title="Calendars">
        {(Object.keys(FEED_COPY) as FeedKind[]).map((kind) => (
          <SettingRow
            key={kind}
            label={FEED_COPY[kind].label}
            hint={FEED_COPY[kind].hint}
            htmlFor={`feed-${kind}`}
          >
            <Switch
              id={`feed-${kind}`}
              checked={feeds.kinds[kind]}
              disabled={!canManage || !feeds.enabled}
              onCheckedChange={(on) => update.mutate({ kinds: { [kind]: on } })}
            />
          </SettingRow>
        ))}
      </SheetSection>
    </IntegrationSheet>
  );
}
