"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

import {
  refreshSalesCenta,
  useGrantAccess,
  useSalesCentaSuggestions,
  type AccessCandidate,
  type SalesCentaSuggestions,
} from "../api";
import { AccessList, useAccessRows } from "./access-list";

/** What a host (page or dialog) needs to draw its own buttons. */
export type AccessStepActions = {
  submit: () => void;
  label: string;
  /** Nothing to ask: the host shows "Done" instead. */
  nothingToAsk: boolean;
  disabled: boolean;
  pending: boolean;
  /** Why the button is off: "Choose what Ada will do". */
  problem: string | null;
};

export type AccessStepResult = { granted: number; declined: number };

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

/** "2 people will get a SalesCenta invite" */
export function accessToast({ granted }: AccessStepResult) {
  return granted
    ? `${people(granted)} will get a SalesCenta invite`
    : "Got it. That’s remembered for next time.";
}

/**
 * "Who will use SalesCenta?" for people just added (or one person on their
 * profile): suggestions to tick, with a role and store each. People who
 * already have a SalesCenta account start ticked: giving access links them,
 * or switches a returning person back on.
 */
type Render = {
  /** Wraps the list (e.g. in a card); the actions are drawn beside it. */
  renderBody?: (body: React.ReactNode) => React.ReactNode;
  /** Null while loading: show only the way out. */
  renderActions: (actions: AccessStepActions | null) => React.ReactNode;
};

const asIs = (body: React.ReactNode) => body;

export function AccessStep({
  employeeIds,
  renderBody = asIs,
  renderActions,
  onDone,
}: Render & {
  employeeIds: string[];
  onDone: (result: AccessStepResult) => void;
}) {
  const query = useSalesCentaSuggestions(employeeIds);

  if (query.isPending) {
    return (
      <>
        {renderBody(
          <div className="flex flex-col gap-3">
            <Skeleton className="h-14 rounded-[14px]" />
            {employeeIds.length > 1 ? (
              <Skeleton className="h-14 rounded-[14px]" />
            ) : null}
          </div>,
        )}
        {renderActions(null)}
      </>
    );
  }
  if (!query.data) {
    return (
      <>
        {renderBody(
          <LoadError
            message={
              extractErrorMessage(query.error) || "Suggestions didn’t load."
            }
            onRetry={() => query.refetch()}
          />,
        )}
        {renderActions(null)}
      </>
    );
  }
  // Keyed by the load, so fresh suggestions start fresh rows.
  return (
    <Loaded
      key={query.dataUpdatedAt}
      data={query.data}
      renderBody={renderBody}
      renderActions={renderActions}
      onDone={onDone}
    />
  );
}

function Loaded({
  data,
  renderBody = asIs,
  renderActions,
  onDone,
}: Render & {
  data: SalesCentaSuggestions;
  onDone: (result: AccessStepResult) => void;
}) {
  const queryClient = useQueryClient();
  const grant = useGrantAccess();

  // Current staff not linked yet; leavers and the already-linked aren't asked.
  const askable = useMemo<AccessCandidate[]>(
    () =>
      data.people
        .filter((p) => p.current && p.status !== "linked")
        .map((p) => ({
          ...p,
          note: p.status === "existing" ? "Has a SalesCenta account" : null,
          preTick: p.status === "existing",
        })),
    [data.people],
  );
  const alreadyLinked = data.people.filter((p) => p.status === "linked").length;
  const access = useAccessRows(askable, data.stores);

  const n = access.ticked.length;
  const first = access.incomplete[0];
  const problem = first
    ? `${access.askStore ? `Choose a role and store for ${first.name}` : `Choose what ${first.name} will do`}${
        access.incomplete.length > 1
          ? ` and ${access.incomplete.length - 1} more`
          : ""
      }.`
    : null;

  const submit = () =>
    grant.mutate(
      { grants: access.grants, declined: access.declined },
      {
        onSuccess: () => {
          refreshSalesCenta(queryClient);
          onDone({ granted: n, declined: access.declined.length });
        },
      },
    );

  const actions: AccessStepActions = {
    submit,
    nothingToAsk: askable.length === 0,
    label: n
      ? `Give ${people(n)} access`
      : askable.length === 1
        ? "They don’t use SalesCenta"
        : "None of them use SalesCenta",
    disabled: Boolean(problem),
    pending: grant.isPending,
    problem,
  };

  return (
    <>
      {renderBody(
        askable.length ? (
          <AccessList
            people={askable}
            stores={data.stores}
            roles={data.roles}
            access={access}
          />
        ) : (
          <EmptyNote>
            {alreadyLinked
              ? "Already on SalesCenta."
              : "Nothing to ask: only current staff can be given access."}
          </EmptyNote>
        ),
      )}
      {renderActions(actions)}
    </>
  );
}

// ------------------------------------------------- after a hire or upload

const STASH = "centa-salescenta-step:";

export type AccessBatch = {
  employeeIds: string[];
  from: "hire" | "upload";
  /** Where to go once it's answered. */
  next: string;
};

/**
 * Keeps who was just added for the step page. A big upload's IDs don't fit
 * in an address, so they wait in this tab's session storage.
 */
export function accessStepUrl(batch: AccessBatch) {
  const id = crypto.randomUUID();
  try {
    sessionStorage.setItem(STASH + id, JSON.stringify(batch));
  } catch {
    return batch.next;
  }
  return `/dashboard/employees/salescenta?batch=${id}`;
}

const noSubscription = () => () => {};

/**
 * The batch for the step page: undefined until the page is in the browser
 * (session storage isn't there while rendering on the server), then the
 * batch, or null if it's gone (another tab, or a cleared session).
 */
export function useAccessBatch(
  id: string | null,
): AccessBatch | null | undefined {
  const raw = useSyncExternalStore(
    noSubscription,
    () => {
      try {
        return id ? sessionStorage.getItem(STASH + id) : null;
      } catch {
        return null;
      }
    },
    () => undefined,
  );
  return useMemo(() => {
    if (raw === undefined) return undefined;
    try {
      const batch = raw ? (JSON.parse(raw) as AccessBatch) : null;
      return batch &&
        Array.isArray(batch.employeeIds) &&
        batch.employeeIds.length
        ? batch
        : null;
    } catch {
      return null;
    }
  }, [raw]);
}
