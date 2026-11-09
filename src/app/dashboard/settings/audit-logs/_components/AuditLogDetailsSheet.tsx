"use client";

import { useState } from "react";
import { format } from "date-fns";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { Button } from "@/shared/ui/button";
import GenericSheet from "@/shared/ui/generic-sheet";
import type { AuditLog } from "@/types/audit.type";

export function AuditLogDetailsSheet({ initialData }: { initialData: AuditLog }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <GenericSheet
      open={isOpen}
      onOpenChange={setIsOpen}
      trigger={
        <Button variant="link" className="p-0" onClick={() => setIsOpen(true)}>
          View
        </Button>
      }
      title="Audit log"
      description={initialData.action}
      position="right"
    >
      <dl className="mt-5">
        <DetailRow label="User">
          <span className="capitalize">{initialData.name ?? "System"}</span>
        </DetailRow>
        <DetailRow label="When">{format(new Date(initialData.timestamp), "d MMM yyyy, h:mm a")}</DetailRow>
        <DetailRow label="Entity">
          <span className="capitalize">{initialData.entity}</span>
        </DetailRow>
        <DetailRow label="Action">
          <span className="capitalize">{initialData.action}</span>
        </DetailRow>
        <DetailRow label="Details">{initialData.details || "–"}</DetailRow>
        <DetailRow label="IP address">{initialData.ipAddress || "–"}</DetailRow>
      </dl>
      {initialData.changes ? (
        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold text-ink">Changes</p>
          <pre className="overflow-auto rounded-xl bg-surface p-4 text-xs text-ink-2">
            {JSON.stringify(initialData.changes, null, 2)}
          </pre>
        </div>
      ) : null}
    </GenericSheet>
  );
}
