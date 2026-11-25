"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";

/** Label on the left, control on the right, with a divider between rows. */
export function SettingRow({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line-faint py-3.5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <Label htmlFor={htmlFor} className="text-sm font-medium text-ink">
          {label}
        </Label>
        {hint ? <p className="mt-0.5 text-[13px] text-ink-3">{hint}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** Saves once, when the field is left, so typing "10" isn't saved as 1 then 10. */
export function SavedNumberInput({
  id,
  value,
  onSave,
  step,
  className,
}: {
  id?: string;
  value: number;
  onSave: (value: number) => void;
  step?: number | string;
  className?: string;
}) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  return (
    <Input
      id={id}
      type="number"
      min={0}
      step={step}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        const next = Number(text);
        if (text === "" || Number.isNaN(next)) setText(String(value));
        else if (next !== value) onSave(next);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
      className={cn("w-24 shrink-0", className)}
    />
  );
}

/** Saves once, when the field is left, so a half-typed time is never stored. */
export function SavedTimeInput({
  id,
  value,
  onSave,
}: {
  id?: string;
  value: string;
  onSave: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);

  return (
    <Input
      id={id}
      type="time"
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        if (!text) setText(value);
        else if (text !== value) onSave(text);
      }}
      className="w-32 shrink-0"
    />
  );
}

/** A comma-separated list that keeps what's typed and saves when the field is left. */
export function SavedListInput({
  id,
  value,
  onSave,
}: {
  id?: string;
  value: string[];
  onSave: (value: string[]) => void;
}) {
  const joined = value.join(", ");
  const [text, setText] = useState(joined);
  useEffect(() => setText(joined), [joined]);

  return (
    <Input
      id={id}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => {
        const next = text
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);
        if (next.join(", ") !== joined) onSave(next);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
      }}
    />
  );
}
