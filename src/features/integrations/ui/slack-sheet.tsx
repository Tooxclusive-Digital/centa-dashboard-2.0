"use client";

import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import {
  useDisconnectSlack,
  useSlackChannels,
  useSlackTest,
  useUpdateSettings,
  type IntegrationsCatalog,
} from "../api";
import { useConnect } from "../use-connect";
import { IntegrationSheet, Notice, SheetSection, type TileState } from "./parts";

export function SlackSheet({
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
  const connection = catalog.slack;
  const settings = catalog.settings.slack;
  const update = useUpdateSettings("slack");
  const channels = useSlackChannels(open && connection?.status === "active" && canManage);
  const test = useSlackTest();
  const disconnect = useDisconnectSlack();
  const { connect, pending } = useConnect();
  const chosen = channels.data?.find((c) => c.id === settings.channelId);
  // Always a label (even empty): with none, Radix copies the chosen option
  // in itself, which clashes with React when the saved name arrives.
  const channelLabel = chosen
    ? `${chosen.isPrivate ? "🔒 " : "#"}${chosen.name}`
    : settings.channelName
      ? `#${settings.channelName}`
      : "";

  return (
    <IntegrationSheet
      integration="slack"
      name="Slack"
      description="Announcements and who’s out in a channel, and each person’s CentaHR notifications as direct messages from the CentaHR app."
      state={state}
      open={open}
      onOpenChange={onOpenChange}
    >
      {!connection ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-2">
            Add CentaHR to your Slack workspace. You’ll choose a channel next.
          </p>
          {canManage ? (
            <Button className="self-start" isLoading={pending === "slack"} onClick={() => connect("slack")}>
              Add to Slack
            </Button>
          ) : (
            <p className="text-[13px] text-ink-3">An admin or HR manager can add Slack.</p>
          )}
        </div>
      ) : (
        <>
          {connection.status === "needs_reconnect" ? (
            <Notice
              action={
                canManage ? (
                  <Button
                    size="sm"
                    variant="outline"
                    className="self-start"
                    isLoading={pending === "slack"}
                    onClick={() => connect("slack")}
                  >
                    Reconnect Slack
                  </Button>
                ) : null
              }
            >
              CentaHR lost access to {connection.accountLabel ?? "Slack"}. Nothing is being posted until
              it’s reconnected.
            </Notice>
          ) : null}

          <SheetSection title="Workspace" hint={connection.accountLabel ?? undefined}>
            <SettingRow
              label="Channel"
              hint="For announcements and who’s out. To use a private channel, invite @CentaHR to it in Slack first."
            >
              <Select
                value={settings.channelId ?? undefined}
                disabled={!canManage || channels.isPending}
                onValueChange={(channelId) => {
                  const channel = channels.data?.find((c) => c.id === channelId);
                  update.mutate({ channelId, channelName: channel?.name ?? null });
                }}
              >
                <SelectTrigger className="w-44 shrink-0" aria-label="Channel">
                  <SelectValue
                    placeholder={channels.isPending ? "Loading…" : "Choose a channel"}
                  >
                    {channelLabel}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(channels.data ?? []).map((channel) => (
                    <SelectItem key={channel.id} value={channel.id}>
                      {channel.isPrivate ? "🔒 " : "#"}
                      {channel.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingRow>
          </SheetSection>

          <SheetSection title="What CentaHR posts">
            <SettingRow
              label="Announcements"
              hint="New announcements, including birthdays, in the channel."
              htmlFor="slack-announcements"
            >
              <Switch
                id="slack-announcements"
                checked={settings.announcements}
                disabled={!canManage}
                onCheckedChange={(on) => update.mutate({ announcements: on })}
              />
            </SettingRow>
            <SettingRow
              label="Who’s out today"
              hint="Weekdays at 8:30, when anyone is on approved leave."
              htmlFor="slack-whos-out"
            >
              <Switch
                id="slack-whos-out"
                checked={settings.whosOutDaily}
                disabled={!canManage}
                onCheckedChange={(on) => update.mutate({ whosOutDaily: on })}
              />
            </SettingRow>
            <SettingRow
              label="Notifications as direct messages"
              hint="Approvals, leave decisions, 1-on-1s and more, matched to Slack by work email. People can turn this off in their profile."
              htmlFor="slack-dms"
            >
              <Switch
                id="slack-dms"
                checked={settings.directMessages}
                disabled={!canManage}
                onCheckedChange={(on) => update.mutate({ directMessages: on })}
              />
            </SettingRow>
          </SheetSection>

          {canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={!settings.channelId || connection.status !== "active"}
                isLoading={test.isPending}
                onClick={() => test.mutate()}
              >
                Send a test message
              </Button>
              <ConfirmDialog
                title="Disconnect Slack?"
                description="CentaHR stops posting and sending direct messages, and is removed from your Slack workspace."
                confirmLabel="Disconnect"
                onConfirm={() => disconnect.mutateAsync().then(() => onOpenChange(false))}
                trigger={
                  <Button variant="ghost" size="sm" className="text-danger-ink">
                    Disconnect
                  </Button>
                }
              />
            </div>
          ) : null}
        </>
      )}
    </IntegrationSheet>
  );
}
