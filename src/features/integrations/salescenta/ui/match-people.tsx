"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import EmptyState from "@/shared/ui/empty-state";
import { FormActions } from "@/shared/ui/form-actions";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { PersonAvatar } from "@/shared/ui/person-avatar";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import {
  MATCHES_KEY,
  useConfirmMatches,
  useGrantAccess,
  useSalesCentaMatches,
  type MatchedPair,
  type OddReason,
  type SalesCentaMatches,
} from "../api";
import { AccessList, useAccessRows } from "./access-list";

const INTEGRATIONS_PATH = "/dashboard/settings/integrations";

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

/**
 * Straight after connecting: confirm who works in both ("Looks right"),
 * then choose who else will use SalesCenta. Also reachable later from the
 * SalesCenta sheet, for anyone new on either side.
 */
export function MatchPeople() {
  const queryClient = useQueryClient();
  const matches = useSalesCentaMatches();
  const [step, setStep] = useState<"match" | "who">("match");

  if (matches.isPending) {
    return (
      <Loading
        title={
          step === "who" ? "Who else will use SalesCenta?" : "Match people"
        }
      />
    );
  }
  if (!matches.data) {
    return <Failed error={matches.error} onRetry={() => matches.refetch()} />;
  }

  const data = matches.data;
  if (
    step === "who" ||
    (data.confident.length === 0 && data.odd.length === 0)
  ) {
    // Keyed by the load, so fresh suggestions start fresh rows.
    return <WhoElse key={matches.dataUpdatedAt} data={data} />;
  }
  return (
    <MatchStep
      data={data}
      onDone={() => {
        setStep("who");
        // Load again (showing the skeleton, not the old list): who else is
        // suggested from the people just linked.
        void queryClient.resetQueries({ queryKey: MATCHES_KEY, exact: true });
      }}
    />
  );
}

// ------------------------------------------------------------- step 1

type OddDecision = "link" | "skip" | "switch_off";

const ODD: Record<
  OddReason,
  {
    say: (pair: MatchedPair) => string;
    options: { value: OddDecision; label: string }[];
  }
> = {
  name_differs: {
    say: (pair) =>
      `Same email, but called ${pair.salescentaName} in SalesCenta.`,
    options: [
      { value: "link", label: "Same person" },
      { value: "skip", label: "Not the same person" },
    ],
  },
  inactive_in_salescenta: {
    say: () =>
      "Switched off in SalesCenta. Linking doesn’t switch them back on.",
    options: [
      { value: "link", label: "Same person" },
      { value: "skip", label: "Not the same person" },
    ],
  },
  left_in_centahr: {
    say: () => "Left in CentaHR, but can still get into SalesCenta.",
    options: [
      { value: "switch_off", label: "Switch off their access" },
      { value: "skip", label: "Leave it" },
    ],
  },
};

function MatchStep({
  data,
  onDone,
}: {
  data: SalesCentaMatches;
  onDone: () => void;
}) {
  const [notSame, setNotSame] = useState<Set<string>>(() => new Set());
  const [decisions, setDecisions] = useState<Record<string, OddDecision>>({});
  const confirm = useConfirmMatches();

  const pair = (p: MatchedPair) => ({
    employeeId: p.employeeId,
    userId: p.userId,
  });
  const kept = data.confident.filter((p) => !notSame.has(p.employeeId));
  const links = [
    ...kept,
    ...data.odd.filter((p) => decisions[p.employeeId] === "link"),
  ].map(pair);
  const switchOff = data.odd
    .filter((p) => decisions[p.employeeId] === "switch_off")
    .map(pair);

  const submitLabel = switchOff.length
    ? links.length
      ? `Link ${people(links.length)} and switch off ${switchOff.length}`
      : `Switch off ${people(switchOff.length)}`
    : links.length
      ? "Looks right"
      : "Continue";

  const submit = () => {
    if (!links.length && !switchOff.length) return onDone();
    confirm.mutate(
      { links, switchOff },
      {
        onSuccess: (result) => {
          const parts = [];
          if (result.linked) parts.push(`${people(result.linked)} linked`);
          if (result.switchedOff)
            parts.push(`${result.switchedOff} being switched off`);
          toast.success(parts.join(", ") || "Saved");
          onDone();
        },
      },
    );
  };

  const counts = [
    data.alreadyLinked ? `${data.alreadyLinked} already linked` : null,
    data.confident.length ? `${data.confident.length} in both` : null,
    data.odd.length ? `${data.odd.length} to check` : null,
  ].filter(Boolean);

  return (
    <>
      <PageHeader title="Match people" description={counts.join(" · ")} />
      <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
        {data.confident.length ? (
          <DashboardCard
            title={`${people(kept.length)} ${kept.length === 1 ? "works" : "work"} in both`}
            description="Same work email and name in CentaHR and SalesCenta."
          >
            <ul className="flex flex-col divide-y divide-line-faint">
              {data.confident.map((p) => {
                const excluded = notSame.has(p.employeeId);
                return (
                  <li
                    key={p.employeeId}
                    className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div
                      className={cn(
                        "flex min-w-0 flex-1 items-center gap-3",
                        excluded && "opacity-50",
                      )}
                    >
                      <PersonAvatar name={p.name} size="md" />
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-semibold text-ink">
                          {p.name}
                        </span>
                        <span className="truncate text-[13px] text-ink-3">
                          {excluded
                            ? "Won’t be linked"
                            : [
                                p.jobRoleTitle,
                                p.salescentaRole &&
                                  `${p.salescentaRole} in SalesCenta`,
                              ]
                                .filter(Boolean)
                                .join(" · ") || p.email}
                        </span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto shrink-0 px-0 text-[13px]"
                      onClick={() =>
                        setNotSame((current) => {
                          const next = new Set(current);
                          if (excluded) next.delete(p.employeeId);
                          else next.add(p.employeeId);
                          return next;
                        })
                      }
                    >
                      {excluded ? "Undo" : "Not the same person"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </DashboardCard>
        ) : null}

        {data.odd.length ? (
          <DashboardCard
            title="Check these"
            description="Nothing happens to these unless you choose. Any left are asked about next time."
          >
            <ul className="flex flex-col divide-y divide-line-faint">
              {data.odd.map((p) => {
                const odd = ODD[p.reason];
                const chosen = decisions[p.employeeId];
                return (
                  <li
                    key={p.employeeId}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <PersonAvatar name={p.name} size="md" />
                      <div className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-semibold text-ink">
                          {p.name}
                        </span>
                        <span className="truncate text-[13px] text-ink-3">
                          {p.email}
                        </span>
                        <span className="mt-0.5 text-[13px] text-warning-ink">
                          {odd.say(p)}
                        </span>
                      </div>
                    </div>
                    <div
                      className="flex shrink-0 flex-wrap gap-2 pl-[50px] sm:pl-0"
                      role="group"
                      aria-label={`${p.name}: what to do`}
                    >
                      {odd.options.map((option) => (
                        <Button
                          key={option.value}
                          type="button"
                          size="sm"
                          variant={
                            chosen === option.value ? "default" : "outline"
                          }
                          aria-pressed={chosen === option.value}
                          onClick={() =>
                            setDecisions((current) => ({
                              ...current,
                              [p.employeeId]: option.value,
                            }))
                          }
                        >
                          {option.label}
                        </Button>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </DashboardCard>
        ) : null}
      </div>

      <FormActions>
        <Button type="button" isLoading={confirm.isPending} onClick={submit}>
          {submitLabel}
        </Button>
        <Button variant="outline" asChild>
          <Link href={INTEGRATIONS_PATH}>Cancel</Link>
        </Button>
      </FormActions>
    </>
  );
}

// ------------------------------------------------------------- step 2

function WhoElse({ data }: { data: SalesCentaMatches }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const access = useAccessRows(data.whoElse, data.stores);
  const grant = useGrantAccess();

  const finish = () => {
    queryClient.removeQueries({ queryKey: MATCHES_KEY });
    router.push(INTEGRATIONS_PATH);
  };

  if (!data.whoElse.length) {
    return (
      <>
        <PageHeader title="Who else will use SalesCenta?" />
        <div className="flex max-w-[840px] flex-col">
          <DashboardCard title="Nobody else to ask about">
            <EmptyNote>
              Everyone in CentaHR is linked, or you’ve said they don’t use
              SalesCenta.
            </EmptyNote>
          </DashboardCard>
        </div>
        <FormActions>
          <Button type="button" onClick={finish}>
            Done
          </Button>
        </FormActions>
      </>
    );
  }

  const n = access.ticked.length;
  const firstMissing = access.incomplete[0];
  const submitLabel = n
    ? `Give ${people(n)} access`
    : "None of them use SalesCenta";

  const submit = () => {
    grant.mutate(
      { grants: access.grants, declined: access.declined },
      {
        onSuccess: () => {
          toast.success(
            n
              ? `${people(n)} will get a SalesCenta invite`
              : "Got it. They won’t be suggested again.",
          );
          finish();
        },
      },
    );
  };

  return (
    <>
      <PageHeader
        title="Who else will use SalesCenta?"
        description={`${people(data.whoElse.length)} in CentaHR ${data.whoElse.length === 1 ? "isn’t" : "aren’t"} on SalesCenta`}
      />
      <div className="flex max-w-[840px] flex-col">
        <DashboardCard
          title="Choose who gets access"
          description="Ticked from what your company already does. Change any role or store, or untick someone. Anyone left unticked is remembered as not using SalesCenta."
        >
          <AccessList
            people={data.whoElse}
            stores={data.stores}
            roles={data.roles}
            access={access}
          />
        </DashboardCard>
      </div>

      <FormActions>
        <Button
          type="button"
          isLoading={grant.isPending}
          disabled={access.incomplete.length > 0}
          onClick={submit}
        >
          {submitLabel}
        </Button>
        <Button variant="outline" asChild>
          <Link href={INTEGRATIONS_PATH}>Not now</Link>
        </Button>
        {firstMissing ? (
          <span className="text-[13px] text-danger-ink">
            {access.askStore
              ? `Choose a role and store for ${firstMissing.name}`
              : `Choose what ${firstMissing.name} will do`}
            {access.incomplete.length > 1
              ? ` and ${access.incomplete.length - 1} more`
              : ""}
            .
          </span>
        ) : null}
      </FormActions>
    </>
  );
}

// ------------------------------------------------------------- states

function Loading({ title }: { title: string }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="flex max-w-[840px] flex-col gap-4">
        <Skeleton className="h-[260px] rounded-[20px]" />
        <Skeleton className="h-[160px] rounded-[20px]" />
      </div>
    </>
  );
}

function Failed({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const status = isAxiosError(error) ? error.response?.status : undefined;
  if (status === 403) {
    return (
      <>
        <PageHeader title="Match people" />
        <EmptyState
          title="Only admins and HR match people"
          description="Ask an admin or HR manager to check who works in both."
          actionLabel="Back to integrations"
          actionHref={INTEGRATIONS_PATH}
        />
      </>
    );
  }
  if (status === 400 || status === 503) {
    return (
      <>
        <PageHeader title="Match people" />
        <EmptyState
          title={
            status === 503
              ? "Couldn’t reach SalesCenta"
              : "SalesCenta isn’t ready"
          }
          description={extractErrorMessage(error)}
          actionLabel="Back to integrations"
          actionHref={INTEGRATIONS_PATH}
        />
      </>
    );
  }
  return (
    <>
      <PageHeader title="Match people" />
      <LoadError message="People didn’t load." onRetry={onRetry} />
    </>
  );
}
