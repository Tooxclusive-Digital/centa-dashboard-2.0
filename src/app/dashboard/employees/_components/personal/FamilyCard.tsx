import React from "react";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/shared/ui/table";
import { PencilIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { RecordLink } from "../records/record-link";
import { employeeBase, recordPath } from "../records/record-config";
import { format, isValid } from "date-fns";

type Dependent = {
  id: string;
  name: string;
  relationship: string;
  dateOfBirth?: string | null;
  isBeneficiary?: boolean | null;
};

function formatDob(d?: string | null) {
  if (!d) return "N/A";
  const dt = new Date(d);
  return isValid(dt) ? format(dt, "MMM dd, yyyy") : "N/A";
}

export function FamilyCard({
  family,
  employeeId,
  editBase,
}: {
  family?: Dependent[] | null;
  employeeId: string;
  editBase?: string;
}) {
  const base = editBase ?? employeeBase(employeeId);
  const rows = family ?? [];

  return (
    <div className="min-w-0 rounded-[20px] border border-line-soft bg-white p-5 sm:p-6">
      {/* Header with Add button */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink first-letter:uppercase">Family</h2>
        <RecordLink add href={recordPath(base, "dependent")} label="Add a dependent" />
      </div>

      {/* Table of dependents, with inline Edit */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Relationship</TableHead>
              <TableHead>Date of birth</TableHead>
              <TableHead className="text-center">Beneficiary</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody className="text-md">
            {rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center text-ink-3"
                >
                  No dependents yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((f) => (
                <TableRow key={f.id}>
                  <TableCell>{f.name || "N/A"}</TableCell>
                  <TableCell>{f.relationship || "N/A"}</TableCell>
                  <TableCell>{formatDob(f.dateOfBirth)}</TableCell>
                  <TableCell className="text-center">
                    {f.isBeneficiary ? "✓" : "—"}
                  </TableCell>
                                    <TableCell>
                    <RowActions
                      label={`Actions for ${f.name}`}
                      actions={[
                        { label: "Edit", icon: PencilIcon, href: recordPath(base, "dependent", f.id) },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
