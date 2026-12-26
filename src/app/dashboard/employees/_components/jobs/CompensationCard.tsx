// src/components/CompensationCard.tsx
import React from "react";
import { format } from "date-fns";
import { KeyValueCard, KeyValueCardProps } from "./KeyValueCard";

export interface Compensation {
  startDate: string;
  grossSalary: number;
  currency: string;
  applyNhf: boolean;
  /** Rent paid in a year, for PAYE rent relief. */
  annualRent?: number;
}

interface CompensationCardProps {
  /** Null until someone's pay has been recorded, as for a new starter. */
  compensations: Compensation | null | undefined;
  employeeId: string;
  editBase?: string;
  readOnly?: boolean;
}

export function CompensationCard({
  compensations,
  employeeId,
  editBase,
  readOnly,
}: CompensationCardProps) {
  const items: KeyValueCardProps["items"] = !compensations ? [] : [
    {
      label: "Effective",
      value: compensations.startDate
        ? format(new Date(compensations.startDate), "PPP")
        : "N/A",
      name: "startDate",
      displayValue: compensations.startDate,
    },
    {
      label: "Gross Salary",
      value: `${compensations.grossSalary.toLocaleString()} `,
      name: "grossSalary",
      displayValue: compensations.grossSalary,
    },
    {
      label: "Annual Rent",
      value: compensations.annualRent
        ? `${compensations.annualRent.toLocaleString()} `
        : "Not recorded",
      name: "annualRent",
      displayValue: compensations.annualRent ?? 0,
    },
    {
      label: "NHF Applied",
      value: compensations.applyNhf ? "Yes" : "No",
      name: "applyNhf",
      displayValue: compensations.applyNhf ? "Yes" : "No",
    },
  ];

  return (
    <KeyValueCard
      title="Compensation"
      items={items}
      fieldName="compensation"
      employeeId={employeeId}
      editBase={editBase}
      readOnly={readOnly}
      emptyText="No pay recorded yet."
    />
  );
}
