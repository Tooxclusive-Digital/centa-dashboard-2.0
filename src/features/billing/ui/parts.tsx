"use client";

import * as React from "react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { focusRing } from "@/shared/ui/focus-ring";
import { CheckIcon, CopyIcon, type IconComponent } from "@/shared/ui/icons";

import { naira } from "../format";
import type { BillLine } from "../types";

/** Two cards side by side, the first a little wider; stacked on a phone. */
export const TWO_COLUMNS = "grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.5fr_1fr]";

/** The big number or name on a billing card. */
export function Big({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] tabular-nums",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function IconTile({ icon: Icon }: { icon: IconComponent }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
    >
      <Icon className="size-[19px]" />
    </span>
  );
}

/** Icon, name and a line under it, with something on the right. */
export function TileRow({
  icon,
  name,
  text,
  children,
  className,
}: {
  icon: IconComponent;
  name: string;
  text: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <li className={cn("flex flex-wrap items-center gap-x-3.5 gap-y-2 sm:flex-nowrap", className)}>
      <IconTile icon={icon} />
      <div className="min-w-0 flex-1 basis-40">
        <p className="font-semibold text-ink">{name}</p>
        <p className="text-[13.5px] text-ink-2">{text}</p>
      </div>
      {children}
    </li>
  );
}

const TONES = {
  good: "bg-success-soft text-success-ink",
  warn: "bg-warning-soft text-warning-ink",
  grey: "bg-fill text-ink-2",
  teal: "bg-primary-soft text-primary",
};
export type Tone = keyof typeof TONES;

/** A tinted note inside a card. */
export function Note({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl px-3.5 py-3 text-[13.5px]", TONES[tone], className)}>{children}</div>
  );
}

export function Tag({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-[26px] shrink-0 items-center whitespace-nowrap rounded-full px-2.5 text-[12.5px] font-semibold",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

export function TickList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5 text-sm text-ink">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5">
          <CheckIcon className="mt-px size-[18px] text-primary" strokeWidth={2.2} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/** A bill's lines, then what credit takes off it. */
export function BillLines({ lines, creditNGN }: { lines: BillLine[]; creditNGN: number }) {
  return (
    <ul className="flex flex-col gap-3 text-sm">
      {lines.map((line) => (
        <li key={line.label} className="flex justify-between gap-4">
          <span className={line.amount < 0 ? "text-success-ink" : "text-ink"}>
            {line.label}
            {line.note && line.amount >= 0 ? (
              <span className="block text-[13px] text-ink-3">{line.note}</span>
            ) : null}
          </span>
          <span
            className={cn("shrink-0 font-medium tabular-nums", line.amount < 0 ? "text-success-ink" : "text-ink")}
          >
            {naira(line.amount)}
          </span>
        </li>
      ))}
      {creditNGN > 0 ? (
        <li className="flex justify-between gap-4 text-success-ink">
          <span>Credit on your account</span>
          <span className="shrink-0 font-medium tabular-nums">{naira(-creditNGN)}</span>
        </li>
      ) : null}
    </ul>
  );
}

export type Step = { state: "done" | "now" | "next" | "bad"; title: string; text: string };

/** What has happened and what comes next, top to bottom. */
export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, i) => {
        const last = i === steps.length - 1;
        return (
          <li key={step.title} aria-current={step.state === "now" ? "step" : undefined} className="flex gap-3.5">
            <span aria-hidden="true" className="flex flex-col items-center gap-1">
              <StepDot state={step.state} />
              {last ? null : <span className="min-h-3.5 w-0.5 flex-1 bg-line" />}
            </span>
            <div className={cn("pt-0.5 text-sm", last ? "" : "pb-4", step.state === "next" ? "text-ink-3" : "text-ink")}>
              <p className="font-semibold">{step.title}</p>
              <p className="text-[13.5px] text-ink-2">{step.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function StepDot({ state }: { state: Step["state"] }) {
  const base = "flex size-[26px] items-center justify-center rounded-full";
  if (state === "done") {
    return (
      <span className={cn(base, "bg-green-ink text-white")}>
        <CheckIcon className="size-[15px]" strokeWidth={2.8} />
      </span>
    );
  }
  if (state === "bad") {
    return <span className={cn(base, "bg-danger text-sm font-bold text-white")}>!</span>;
  }
  return (
    <span className={cn(base, "border-2 bg-white", state === "now" ? "border-primary" : "border-line")}>
      {state === "now" ? <span className="size-2.5 rounded-full bg-primary" /> : null}
    </span>
  );
}

/** One of two or three ways to do something, as a card with a radio button. */
export function OptionCard({
  name,
  checked,
  onChange,
  title,
  right,
  children,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  right?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3.5 rounded-[14px] border-2 px-4 py-3.5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary/35",
        checked ? "border-primary bg-primary-soft/40" : "border-line-soft bg-white hover:border-line",
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="mt-0.5 size-5 shrink-0 accent-primary outline-none"
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap justify-between gap-x-3.5 gap-y-0.5 text-[15px] font-semibold text-ink">
          <span>{title}</span>
          {right ? <span className="tabular-nums">{right}</span> : null}
        </span>
        <span className="mt-0.5 block text-[13.5px] text-ink-2">{children}</span>
      </span>
    </label>
  );
}

/** The card's brand, drawn as its name: Visa, Mastercard, Verve. */
export function CardMark({ brand }: { brand: string | null }) {
  const name = brand?.trim() || "Card";
  return (
    <span
      aria-hidden="true"
      className="flex h-[30px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-[7px] border border-line-soft bg-white px-1 text-[10px] font-bold uppercase italic text-blue-ink"
    >
      {name.length > 7 ? name.slice(0, 6) : name}
    </span>
  );
}

export function CopyButton({
  value,
  label,
  variant = "outline",
  size = "sm",
}: {
  value: string;
  /** What's being copied, for screen readers: "account number". */
  label: string;
  variant?: "default" | "outline";
  size?: "default" | "sm";
}) {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      toast.error(`Your browser didn’t let us copy it. The ${label} is ${value}.`);
    }
  };

  return (
    <Button variant={variant} size={size} onClick={copy} aria-label={`Copy the ${label}`}>
      {copied ? <CheckIcon strokeWidth={2.4} /> : <CopyIcon />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </Button>
  );
}

/** A text link that's a button: "Keep Growth", "Edit". */
export function TextButton({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "cursor-pointer rounded-sm text-sm font-semibold text-primary underline-offset-[3px] hover:text-primary-hover hover:underline disabled:cursor-default disabled:opacity-50",
        focusRing,
        className,
      )}
      {...props}
    />
  );
}
