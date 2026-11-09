import React from "react";
import { format, isValid } from "date-fns";
import { RecordLink } from "../records/record-link";
import { employeeBase, recordPath } from "../records/record-config";

type Certification = {
  id: string;
  name?: string | null;
  authority?: string | null;
  licenseNumber?: string | null;
  issueDate?: string | null; // ISO or yyyy-mm-dd
  expiryDate?: string | null; // nullable for non-expiring
  documentUrl?: string | null;
};

function fmtDate(d?: string | null) {
  if (!d) return "N/A";
  const dt = new Date(d);
  return isValid(dt) ? format(dt, "MMM dd, yyyy") : "N/A";
}

export function CertificationsCard({
  certifications,
  employeeId,
  editBase,
}: {
  certifications?: Certification[] | null;
  employeeId: string;
  editBase?: string;
}) {
  const base = editBase ?? employeeBase(employeeId);
  const items = certifications ?? [];

  return (
    <div className="min-w-0 rounded-[20px] border border-line-soft bg-white p-5 sm:p-6">
      {/* Header with Add button */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink first-letter:uppercase">Certifications</h2>
        <RecordLink add href={recordPath(base, "certification")} label="Add a certification" />
      </div>

      {/* List */}
      <div className="space-y-4 text-sm">
        {items.length === 0 ? (
          <div className="text-ink-3">No certifications yet.</div>
        ) : (
          items.map((c) => {
            const issue = fmtDate(c.issueDate);
            const expiry = c.expiryDate ? fmtDate(c.expiryDate) : "Present";
            const hasDoc = !!c.documentUrl;

            return (
              <div key={c.id} className="flex items-start">
                <div className="flex-1 space-y-1">
                  <div className="flex justify-between items-center gap-3">
                    <p className="font-semibold">
                      {c.name || "Untitled"}{" "}
                      <span className="text-ink-3">at</span>{" "}
                      {c.authority || "N/A"}
                    </p>
                    <RecordLink
                      href={recordPath(base, "certification", c.id)}
                      label={`Edit ${c.name || "certification"}`}
                    />
                  </div>

                  <p>
                    <span className="text-ink-3">License #:</span>{" "}
                    {c.licenseNumber || "N/A"}
                  </p>

                  <p className="text-ink-3">
                    {issue} → {expiry}
                  </p>

                  {hasDoc ? (
                    <a
                      href={c.documentUrl!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-primary underline"
                    >
                      View document
                    </a>
                  ) : (
                    <span className="text-sm text-ink-3">
                      No document attached
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
