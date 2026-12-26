// src/components/KeyValueCard.tsx
import React from "react";
import { RecordLink } from "../records/record-link";
import { employeeBase, recordPath } from "../records/record-config";
import Link from "next/link";
import { Button } from "@/shared/ui/button";
import { PencilIcon } from "@/shared/ui/icons";

export interface KeyValueCardProps {
  title: string;
  items: {
    label: string;
    value: string;
    displayValue?: React.ReactNode;
    name: string;
  }[];
  fieldName: string;
  employeeId: string;
  /** Hides the edit control, e.g. for employees viewing their own record. */
  readOnly?: boolean;
  /** Employee page the edit link sits under. Defaults to the dashboard. */
  editBase?: string;
  /** Shown when there are no items. */
  emptyText?: string;
}

export function KeyValueCard({
  title,
  items,
  fieldName,
  employeeId,
  readOnly = false,
  editBase,
  emptyText,
}: KeyValueCardProps) {
  const base = editBase ?? employeeBase(employeeId);

  return (
    <div className="rounded-[20px] border border-line-soft bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="mb-5 font-display text-lg font-semibold tracking-[-0.01em] text-ink first-letter:uppercase">{title}</h2>
        {readOnly ? null : fieldName !== "employee" ? (
          <RecordLink
            href={recordPath(base, fieldName as "finance" | "compensation")}
            label={`Edit ${title.toLowerCase()}`}
          />
        ) : (
          <Button variant="ghost" size="icon" asChild>
            <Link
              href={`/dashboard/employees/${employeeId}/employment/edit`}
              aria-label="Edit employment details"
            >
              <PencilIcon />
            </Link>
          </Button>
        )}
      </div>
      <div className="space-y-2 text-md">
        {items.length === 0 && emptyText ? (
          <p className="text-sm text-ink-3">{emptyText}</p>
        ) : null}
        {items.map((item) => (
          <div key={item.label} className="flex justify-between">
            <p className="font-semibold">{item.label}</p>
            <p className="w-[50%] capitalize">{item.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
