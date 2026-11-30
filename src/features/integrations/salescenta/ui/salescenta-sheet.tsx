"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { SettingRow } from "@/shared/ui/setting-controls";

import type { IntegrationsCatalog } from "../../api";
import {
  IntegrationSheet,
  Notice,
  SheetSection,
  type TileState,
} from "../../ui/parts";
import { useConnect } from "../../use-connect";
import {
  MATCH_PATH,
  useDisconnectSalesCenta,
  useSalesCentaPrompts,
  useSalesCentaStatus,
} from "../api";
import { LearnedList } from "./learned-list";
import { PromptList } from "./prompt-list";

const CHANGE_NAMES: Record<string, string> = {
  "staff.create": "Giving access",
  "staff.update": "Changing access",
  "staff.offboard": "Switching off",
  links: "Linking people",
};

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(
    new Date(iso),
  );

export function SalesCentaSheet({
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
  const router = useRouter();
  const connection = catalog.salescenta ?? null;
  const status = useSalesCentaStatus(open && Boolean(connection));
  const prompts = useSalesCentaPrompts(
    open && Boolean(status.data?.openPrompts),
  );
  const disconnect = useDisconnectSalesCenta();
  // Straight on to matching once the owner has approved.
  const { connect, pending } = useConnect({
    onConnected: (provider) => {
      if (provider === "salescenta") router.push(MATCH_PATH);
    },
  });

  const reconnectButton = canManage ? (
    <Button
      size="sm"
      variant="outline"
      className="self-start"
      isLoading={pending === "salescenta"}
      onClick={() => connect("salescenta")}
    >
      Reconnect SalesCenta
    </Button>
  ) : null;

  return (
    <IntegrationSheet
      integration="salescenta"
      name="SalesCenta"
      description="New hires get into your shop, POS and deals, changes follow them, and leavers are switched off with their deals handed to their line manager."
      state={state}
      open={open}
      onOpenChange={onOpenChange}
    >
      {!connection ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-ink-2">
            Connect your SalesCenta account. Someone who runs it in SalesCenta
            approves, then you’ll check who works in both.
          </p>
          {canManage ? (
            <Button
              className="self-start"
              isLoading={pending === "salescenta"}
              onClick={() => connect("salescenta")}
            >
              Connect SalesCenta
            </Button>
          ) : (
            <p className="text-[13px] text-ink-3">
              An admin or HR manager can connect SalesCenta.
            </p>
          )}
        </div>
      ) : (
        <>
          {connection.status === "needs_reconnect" ? (
            <Notice action={reconnectButton}>
              CentaHR lost access to {connection.accountLabel ?? "SalesCenta"}.
              Hires and leavers aren’t reaching SalesCenta until it’s
              reconnected.
            </Notice>
          ) : null}

          {status.isPending ? (
            <div className="flex flex-col gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-[120px] rounded-[16px]" />
            </div>
          ) : !status.data ? (
            <LoadError
              message="SalesCenta’s details didn’t load."
              onRetry={() => status.refetch()}
            />
          ) : (
            <>
              {status.data.linkedPeople === 0 &&
              connection.status === "active" &&
              canManage ? (
                <Notice
                  tone="success"
                  action={
                    <Button size="sm" className="self-start" asChild>
                      <Link href={MATCH_PATH}>Match people</Link>
                    </Button>
                  }
                >
                  Connected. Next, check who works in both, so CentaHR can keep
                  them in step.
                </Notice>
              ) : null}

              <SheetSection
                title="People"
                hint={connection.accountLabel ?? undefined}
              >
                <div className="flex flex-col divide-y divide-line-faint">
                  <SettingRow
                    label="Linked with SalesCenta"
                    hint={
                      status.data.pendingChanges
                        ? `${plural(status.data.pendingChanges, "change", "changes")} on the way.`
                        : "Hires, changes and leavers reach SalesCenta for them."
                    }
                  >
                    <span className="text-[15px] font-semibold tabular-nums text-ink">
                      {status.data.linkedPeople}
                    </span>
                  </SettingRow>
                  {canManage ? (
                    <SettingRow
                      label="Match people"
                      hint="Check who works in both, and who else should use SalesCenta."
                    >
                      <Button size="sm" variant="outline" asChild>
                        <Link href={MATCH_PATH}>Open</Link>
                      </Button>
                    </SettingRow>
                  ) : null}
                </div>
              </SheetSection>

              {status.data.openPrompts && prompts.data?.length ? (
                <SheetSection
                  title="Questions"
                  hint="From new jobs, moves and leavers CentaHR wasn’t sure about. One tap each."
                >
                  <PromptList prompts={prompts.data} canAnswer={canManage} />
                </SheetSection>
              ) : null}

              {status.data.failedChanges.length ? (
                <SheetSection
                  title="Didn’t go through"
                  hint="SalesCenta turned these down, so they need sorting out there."
                >
                  <ul className="flex flex-col divide-y divide-line-faint">
                    {status.data.failedChanges.map((change) => (
                      <li
                        key={change.id}
                        className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="min-w-0 truncate font-medium text-ink">
                            {change.name ?? "Someone no longer in CentaHR"}
                          </span>
                          <span className="shrink-0 text-[13px] text-ink-3">
                            {shortDate(change.at)}
                          </span>
                        </div>
                        <p className="text-[13px] text-ink-3">
                          {CHANGE_NAMES[change.kind] ?? "A change"}
                          {change.error ? ` · ${change.error}` : ""}
                        </p>
                      </li>
                    ))}
                  </ul>
                </SheetSection>
              ) : null}

              <SheetSection
                title="What CentaHR has learned"
                hint="From your own staff: what people in each job have in SalesCenta. Correct any line."
              >
                <LearnedList enabled={open} canManage={canManage} />
              </SheetSection>
            </>
          )}

          {canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <ConfirmDialog
                title="Disconnect SalesCenta?"
                description="CentaHR stops sending hires, changes and leavers to SalesCenta. Nobody’s SalesCenta access changes."
                confirmLabel="Disconnect"
                onConfirm={() =>
                  disconnect.mutateAsync().then(() => onOpenChange(false))
                }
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
