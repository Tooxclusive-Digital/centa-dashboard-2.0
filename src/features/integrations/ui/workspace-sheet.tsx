"use client";

import { useState } from "react";
import { format } from "date-fns";

import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

import { useUpdateSettings, useVerifyWorkspace, type IntegrationsCatalog } from "../api";
import { CopyField, IntegrationSheet, Notice, SheetSection, type TileState } from "./parts";

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[12px] font-semibold text-primary">
        {n}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <p className="text-sm font-medium text-ink">{title}</p>
        {children}
      </div>
    </li>
  );
}

/** Saves when the field is left; a new saved value starts it afresh. */
function DomainInput({
  saved,
  disabled,
  onSave,
}: {
  saved: string | null;
  disabled: boolean;
  onSave: (domain: string | null) => void;
}) {
  const [domain, setDomain] = useState(saved ?? "");
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="workspace-domain" className="sr-only">
        Domain
      </Label>
      <Input
        id="workspace-domain"
        placeholder="acme.com"
        value={domain}
        disabled={disabled}
        onChange={(e) => setDomain(e.target.value)}
        onBlur={() => {
          const next = domain.trim().toLowerCase().replace(/^@/, "");
          if (next !== (saved ?? "")) onSave(next || null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
    </div>
  );
}

export function WorkspaceSheet({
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
  const settings = catalog.settings.google_workspace;
  const update = useUpdateSettings("google_workspace");
  const verify = useVerifyWorkspace();

  return (
    <IntegrationSheet
      integration="google_workspace"
      name="Google Workspace"
      description="Puts approved leave on everyone’s Google calendar as out of office, including people who haven’t connected their own. Your Google Workspace admin approves CentaHR once."
      state={state}
      open={open}
      onOpenChange={onOpenChange}
    >
      {settings.verifiedAt ? (
        <Notice tone="success">
          Verified for {settings.domain} on {format(new Date(settings.verifiedAt), "d MMM yyyy")}.
        </Notice>
      ) : null}

      <ol className="flex flex-col gap-5">
        <Step n={1} title="Your Google Workspace domain">
          <DomainInput
            key={settings.domain ?? ""}
            saved={settings.domain}
            disabled={!canManage}
            onSave={(domain) => update.mutate({ domain })}
          />
        </Step>
        {catalog.workspace ? (
          <Step n={2} title="In Google Admin, allow CentaHR">
            <p className="text-[13px] text-ink-3">
              Security › Access and data control › API controls › Manage domain-wide delegation › Add new.
            </p>
            <CopyField label="Client ID" value={catalog.workspace.clientId} />
            <CopyField label="OAuth scopes" value={catalog.workspace.scopes.join(",")} />
          </Step>
        ) : null}
        <Step n={3} title="Check it works">
          <p className="text-[13px] text-ink-3">
            Sign in to CentaHR with your {settings.domain ? `@${settings.domain}` : "work"} account, then
            verify. Google can take a few minutes to apply step 2.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="self-start"
            disabled={!canManage || !settings.domain}
            isLoading={verify.isPending}
            onClick={() => verify.mutate()}
          >
            {settings.verifiedAt ? "Verify again" : "Verify"}
          </Button>
        </Step>
      </ol>

      <SheetSection title="Leave">
        <SettingRow
          label="Out of office for everyone"
          hint={
            settings.verifiedAt
              ? "Approved leave goes on each person’s calendar in your domain."
              : "Verify first."
          }
          htmlFor="workspace-ooo"
        >
          <Switch
            id="workspace-ooo"
            checked={settings.outOfOffice}
            disabled={!canManage || !settings.verifiedAt}
            onCheckedChange={(on) => update.mutate({ outOfOffice: on })}
          />
        </SettingRow>
      </SheetSection>
    </IntegrationSheet>
  );
}
