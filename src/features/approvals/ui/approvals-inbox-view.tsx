"use client";

import { useMemo, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useApprovalActions, useApprovalsInbox } from "../hooks/use-approvals";
import type { ApprovalItem, ApprovalKind } from "../types";
import { ApprovalRow, itemKey, KIND_META } from "./approval-row";
import { RejectDialog } from "./reject-dialog";
import { StandInDialog, StandInStrip } from "./stand-in";

type Filter = "all" | ApprovalKind;
const KINDS: ApprovalKind[] = ["leave", "expense", "asset", "task", "timesheet", "probation"];
const PLURAL: Record<ApprovalKind, string> = {
  leave: "Leave",
  expense: "Expenses",
  asset: "Assets",
  task: "Tasks",
  timesheet: "Timesheets",
  probation: "Probation",
};

function describe(count: number, escalateAfterDays: number) {
  const waiting = count === 0 ? "Nothing is waiting for you." : `${count} waiting for you, oldest first.`;
  return escalateAfterDays > 0
    ? `${waiting} After ${escalateAfterDays} days, a request also goes to the approver’s manager and HR.`
    : waiting;
}

/** Everything waiting on this person, from every module, decided in place. */
export function ApprovalsInboxView({ selfService = false }: { selfService?: boolean }) {
  const { data, isPending, refetch } = useApprovalsInbox();
  const { single, bulk } = useApprovalActions();

  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejecting, setRejecting] = useState<ApprovalItem | "bulk" | null>(null);
  const [confirmingBulk, setConfirmingBulk] = useState(false);
  const [handingOver, setHandingOver] = useState(false);

  const items = useMemo(() => data?.items ?? [], [data]);
  const visible = useMemo(
    () => (filter === "all" ? items : items.filter((item) => item.kind === filter)),
    [items, filter],
  );
  // Rows decided elsewhere, or hidden by the filter, drop out of the selection.
  const chosen = visible.filter((item) => selected.has(itemKey(item)));
  const allChosen = visible.length > 0 && chosen.length === visible.length;

  const toggle = (item: ApprovalItem, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(itemKey(item));
      else next.delete(itemKey(item));
      return next;
    });

  const clear = () => setSelected(new Set());
  const refs = chosen.map(({ kind, id }) => ({ kind, id }));
  const rowBusy = (item: ApprovalItem) =>
    bulk.isPending || (single.isPending && single.variables?.id === item.id);

  const header = (
    <PageHeader
      title="Approvals"
      description={data ? describe(items.length, data.timing.escalateAfterDays) : "What’s waiting for your decision."}
    >
      <Button variant="outline" onClick={() => setHandingOver(true)}>
        Hand over approvals
      </Button>
    </PageHeader>
  );

  if (isPending) {
    return (
      <>
        {header}
        <Skeleton className="h-[320px] rounded-[20px]" />
      </>
    );
  }
  if (!data) {
    return (
      <>
        {header}
        <LoadError message="Your approvals didn’t load." onRetry={() => refetch()} />
      </>
    );
  }

  const taskBasePath = selfService ? "/ess/performance/goals" : "/dashboard/performance/goals";
  const count = (kind: ApprovalKind) => items.filter((item) => item.kind === kind).length;

  return (
    <>
      {header}
      <StandInStrip />

      {items.length === 0 ? (
        <DashboardCard title="All clear">
          <EmptyNote>Nothing is waiting for you.</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          <FilterPills
            value={filter}
            onChange={(next) => {
              setFilter(next);
              clear();
            }}
            label="Filter approvals"
            options={[
              { value: "all", label: "All", count: items.length },
              ...KINDS.filter((kind) => count(kind) > 0).map((kind) => ({
                value: kind,
                label: PLURAL[kind],
                count: count(kind),
              })),
            ]}
          />

          <div className="overflow-hidden rounded-[20px] border border-line-soft bg-white">
            <div className="flex min-h-14 flex-wrap items-center gap-3 border-b border-line-soft px-4 py-2.5 sm:px-5">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-ink-2">
                <Checkbox
                  checked={allChosen}
                  onCheckedChange={(checked) =>
                    setSelected(checked === true ? new Set(visible.map(itemKey)) : new Set())
                  }
                  aria-label="Select all"
                />
                {chosen.length ? `${chosen.length} selected` : "Select all"}
              </label>
              {chosen.length ? (
                <div className="ml-auto flex gap-2">
                  <Button size="sm" disabled={bulk.isPending} onClick={() => setConfirmingBulk(true)}>
                    Approve {chosen.length}
                  </Button>
                  <Button size="sm" variant="outline" disabled={bulk.isPending} onClick={() => setRejecting("bulk")}>
                    Reject {chosen.length}
                  </Button>
                </div>
              ) : null}
            </div>

            <ul className="divide-y divide-line-soft">
              {visible.map((item) => (
                <ApprovalRow
                  key={itemKey(item)}
                  item={item}
                  selected={selected.has(itemKey(item))}
                  busy={rowBusy(item)}
                  taskBasePath={taskBasePath}
                  onToggle={(on) => toggle(item, on)}
                  onApprove={() => single.mutate({ kind: item.kind, id: item.id, decision: "approve" })}
                  onReject={() => setRejecting(item)}
                />
              ))}
            </ul>
          </div>
        </>
      )}

      <AlertDialog open={confirmingBulk} onOpenChange={setConfirmingBulk}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Approve {chosen.length} {chosen.length === 1 ? "request" : "requests"}?
            </AlertDialogTitle>
            <AlertDialogDescription>Each person is told straight away.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => bulk.mutate({ items: refs, decision: "approve" }, { onSuccess: clear })}
            >
              Approve
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <RejectDialog
        open={rejecting !== null}
        onOpenChange={(open) => {
          if (!open) setRejecting(null);
        }}
        busy={single.isPending || bulk.isPending}
        subject={
          rejecting === "bulk"
            ? `${chosen.length} ${chosen.length === 1 ? "request" : "requests"}`
            : rejecting
              ? `${rejecting.requester.name}’s ${KIND_META[rejecting.kind].noun}`
              : ""
        }
        onConfirm={(reason) => {
          const done = { onSuccess: () => setRejecting(null) };
          if (rejecting === "bulk") {
            bulk.mutate({ items: refs, decision: "reject", reason }, { onSuccess: () => { clear(); setRejecting(null); } });
          } else if (rejecting) {
            single.mutate({ kind: rejecting.kind, id: rejecting.id, decision: "reject", reason }, done);
          }
        }}
      />

      <StandInDialog open={handingOver} onOpenChange={setHandingOver} />
    </>
  );
}
