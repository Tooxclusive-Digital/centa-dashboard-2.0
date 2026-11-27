"use client";

import Link from "next/link";
import { format, isValid, parseISO } from "date-fns";

import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  BoxIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  ExternalLinkIcon,
  ReceiptIcon,
  TargetIcon,
  UserIcon,
  type IconComponent,
} from "@/shared/ui/icons";
import { formatCurrency } from "@/shared/utils/formatCurrency";

import type { ApprovalItem, ApprovalKind } from "../types";

export const KIND_META: Record<ApprovalKind, { label: string; noun: string; icon: IconComponent }> = {
  leave: { label: "Leave", noun: "leave request", icon: CalendarIcon },
  expense: { label: "Reimbursement", noun: "reimbursement", icon: ReceiptIcon },
  asset: { label: "Asset", noun: "asset request", icon: BoxIcon },
  task: { label: "Task", noun: "task", icon: TargetIcon },
  timesheet: { label: "Timesheet", noun: "timesheet correction", icon: ClockIcon },
  probation: { label: "Probation", noun: "probation recommendation", icon: UserIcon },
};

const day = (value: string | null) => {
  if (!value) return null;
  const parsed = parseISO(value);
  return isValid(parsed) ? format(parsed, "d MMM yyyy") : value;
};

const clock = (label: string, value: string | null) =>
  value ? `${label} ${format(parseISO(value), "HH:mm")}` : null;

function factsOf(item: ApprovalItem) {
  switch (item.kind) {
    case "leave": {
      const days = item.days ? `${item.days} ${item.days === 1 ? "day" : "days"}` : null;
      const range = item.startDate === item.endDate ? day(item.startDate) : `${day(item.startDate)} to ${day(item.endDate)}`;
      return [range, days];
    }
    case "expense":
      return [item.amount !== null ? formatCurrency(item.amount) : null, day(item.startDate)];
    case "asset":
      return [item.urgency ? `${item.urgency} urgency` : null, day(item.startDate)];
    case "task":
      return [item.endDate ? `Due ${day(item.endDate)}` : null];
    case "timesheet":
      return [day(item.startDate), clock("In", item.clockIn), clock("Out", item.clockOut)];
    case "probation": {
      const outcome =
        item.recommendation === "confirm"
          ? "Recommends confirming"
          : item.recommendation === "extend"
            ? `Recommends extending to ${day(item.endDate)}`
            : "Recommends ending employment";
      return [outcome, item.startDate ? `Ends ${day(item.startDate)}` : null];
    }
  }
}

const waited = (days: number) => (days === 0 ? "Today" : `Waiting ${days} ${days === 1 ? "day" : "days"}`);

export function itemKey(item: { kind: ApprovalKind; id: string }) {
  return `${item.kind}:${item.id}`;
}

/** One request, with everything needed to decide it without leaving the inbox. */
export function ApprovalRow({
  item,
  selected,
  busy,
  taskBasePath,
  onToggle,
  onApprove,
  onReject,
}: {
  item: ApprovalItem;
  selected: boolean;
  busy: boolean;
  taskBasePath: string;
  onToggle: (checked: boolean) => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const meta = KIND_META[item.kind];
  const Icon = meta.icon;
  const facts = factsOf(item).filter(Boolean).join(" · ");
  const who = [item.requester.jobRole, item.requester.department].filter(Boolean).join(" · ");
  const canOpenTask = item.kind === "task" && item.reason === "yours";

  return (
    <li className={cn("flex gap-3 p-4 sm:p-5", selected && "bg-primary-soft/40")}>
      <Checkbox
        checked={selected}
        onCheckedChange={(checked) => onToggle(checked === true)}
        aria-label={`Select ${item.requester.name}’s ${meta.noun}`}
        className="mt-2.5"
      />
      <Avatars name={item.requester.name} src={item.requester.avatarUrl ?? undefined} size="md" />

      <div className="flex min-w-0 flex-1 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2 text-[15px] font-semibold capitalize text-ink">
            {item.requester.name}
            {who ? <span className="text-[13px] font-normal normal-case text-ink-3">{who}</span> : null}
          </p>

          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Icon aria-hidden className="size-4 text-ink-3" />
              <span className="first-letter:uppercase">{item.title}</span>
            </span>
            {facts ? <span className="tabular-nums text-ink-2">{facts}</span> : null}
          </p>

          {item.detail ? <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm text-ink-2">{item.detail}</p> : null}

          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-ink-3">
            <span>{waited(item.ageDays)}</span>
            {item.step.total > 1 ? (
              <span>
                Step {item.step.number} of {item.step.total} · {item.step.label}
              </span>
            ) : null}
            {item.reason === "delegated" ? (
              <span className="rounded-full bg-primary-soft px-2 py-0.5 font-semibold text-primary">
                Standing in{item.onBehalfOf ? ` for ${item.onBehalfOf}` : ""}
              </span>
            ) : null}
            {item.reason === "escalated" ? (
              <span className="rounded-full bg-warning-soft px-2 py-0.5 font-semibold text-warning-ink">
                Escalated{item.onBehalfOf ? ` from ${item.onBehalfOf}` : ""}
              </span>
            ) : null}
            {item.kind === "probation" && item.recommendation === "end" ? (
              <span>Approving records the decision. You then start their offboarding.</span>
            ) : null}
            {item.receiptUrl ? (
              <a
                href={item.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("inline-flex items-center gap-1 rounded font-semibold text-primary hover:underline", focusRing)}
              >
                Receipt
                <ExternalLinkIcon aria-hidden className="size-3.5" />
              </a>
            ) : null}
            {canOpenTask ? (
              <Link
                href={`${taskBasePath}/${item.id}`}
                className={cn("inline-flex items-center gap-1 rounded font-semibold text-primary hover:underline", focusRing)}
              >
                Open task
              </Link>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 gap-2">
          <Button onClick={onApprove} disabled={busy} className="flex-1 lg:flex-none">
            <CheckIcon />
            Approve
          </Button>
          <Button variant="outline" onClick={onReject} disabled={busy} className="flex-1 lg:flex-none">
            <CloseIcon />
            {item.kind === "probation" ? "Send back" : "Reject"}
          </Button>
        </div>
      </div>
    </li>
  );
}
