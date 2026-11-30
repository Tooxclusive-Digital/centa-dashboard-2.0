"use client";

import { useState } from "react";
import { FiAlertTriangle, FiCheck, FiCopy } from "react-icons/fi";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/shared/ui/sheet";
import { StatusBadge } from "@/shared/ui/status-badge";

import { BrandMark, type IntegrationKey } from "./brand";

export type TileState = "on" | "off" | "attention" | "unavailable" | "soon";

const STATES: Record<
  TileState,
  { status: "active" | "draft" | "overdue" | "archived" | "upcoming"; label: string }
> = {
  on: { status: "active", label: "On" },
  off: { status: "draft", label: "Off" },
  attention: { status: "overdue", label: "Needs attention" },
  unavailable: { status: "archived", label: "Not available yet" },
  soon: { status: "upcoming", label: "Coming soon" },
};

export function StateBadge({ state }: { state: TileState }) {
  const { status, label } = STATES[state];
  return <StatusBadge status={status} label={label} />;
}

/** One integration on the Settings > Integrations page. */
export function IntegrationTile({
  integration,
  name,
  summary,
  state,
  meta,
  onOpen,
}: {
  integration: IntegrationKey;
  name: string;
  summary: string;
  state: TileState;
  /** A line of live facts: who's connected, which channel. */
  meta?: React.ReactNode;
  onOpen: () => void;
}) {
  const unavailable = state === "unavailable" || state === "soon";
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={unavailable}
      className={cn(
        "group flex min-h-[188px] flex-col gap-4 rounded-[20px] border border-line-soft bg-white p-5 text-left transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
        unavailable
          ? "cursor-default opacity-70"
          : "hover:border-line hover:shadow-[0_8px_24px_rgba(13,59,65,0.08)]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <BrandMark integration={integration} />
        <StateBadge state={state} />
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <p className="text-[15px] font-semibold text-ink">{name}</p>
        <p className="text-[13px] leading-relaxed text-ink-3">{summary}</p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line-faint pt-3 text-[13px]">
        <span className="min-w-0 truncate text-ink-2">{meta}</span>
        {unavailable ? null : (
          <span className="shrink-0 font-medium text-primary group-hover:underline">
            {state === "off" ? "Set up" : "Manage"}
          </span>
        )}
      </div>
    </button>
  );
}

/** The side sheet each tile opens. */
export function IntegrationSheet({
  integration,
  name,
  description,
  state,
  open,
  onOpenChange,
  children,
}: {
  integration: IntegrationKey;
  name: string;
  description: string;
  state: TileState;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[min(30rem,calc(100vw-1rem))] gap-6">
        <SheetHeader className="gap-3">
          <div className="flex items-center gap-3 pr-8">
            <BrandMark integration={integration} />
            <div className="flex min-w-0 flex-col gap-1">
              <SheetTitle>{name}</SheetTitle>
              <StateBadge state={state} />
            </div>
          </div>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        {children}
      </SheetContent>
    </Sheet>
  );
}

/** A titled group of rows inside a sheet. */
export function SheetSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-ink-3">{title}</h3>
        {hint ? <p className="text-[13px] text-ink-3">{hint}</p> : null}
      </div>
      <div className="rounded-[16px] border border-line-soft px-4 py-3.5">{children}</div>
    </section>
  );
}

/** A warning strip: a broken connection, or something still to do. */
export function Notice({
  tone = "warning",
  children,
  action,
}: {
  tone?: "warning" | "success";
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-[14px] px-4 py-3 text-[13px]",
        tone === "warning" ? "bg-warning-soft text-warning-ink" : "bg-success-soft text-success-ink",
      )}
    >
      {tone === "warning" ? (
        <FiAlertTriangle className="mt-0.5 shrink-0" aria-hidden="true" />
      ) : (
        <FiCheck className="mt-0.5 shrink-0" aria-hidden="true" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>{children}</div>
        {action}
      </div>
    </div>
  );
}

/** A value to paste somewhere else, with a copy button. */
export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink-2">{label}</span>
      <div className="flex items-center gap-2 rounded-[12px] border border-line-soft bg-surface py-1.5 pl-3 pr-1.5">
        <code className="min-w-0 flex-1 truncate text-[13px] text-ink">{value}</code>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={async () => {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
          }}
        >
          {copied ? <FiCheck /> : <FiCopy />}
          <span className="sr-only sm:not-sr-only">{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
    </div>
  );
}

/** "3 people connected · 1 needs to reconnect" */
export function peopleLine(people: { connected: number; needsAttention: number }) {
  const parts = [
    people.connected === 0
      ? "Nobody connected yet"
      : `${people.connected} ${people.connected === 1 ? "person" : "people"} connected`,
  ];
  if (people.needsAttention) {
    parts.push(`${people.needsAttention} to reconnect`);
  }
  return parts.join(" · ");
}
