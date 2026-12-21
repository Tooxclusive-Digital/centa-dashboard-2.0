// src/components/EmploymentDetailsCard.tsx
import React from "react";
import { format } from "date-fns";
import { KeyValueCard, KeyValueCardProps } from "./KeyValueCard";
import { ManagerCard, Manager } from "./ManagerCard";
import { OffboardingAction } from "./OffboardingAction";

export interface EmploymentDetails {
  employeeNumber: string;
  employmentStatus: string;
  effectiveDate: string;
  probationEndDate: string | null;
  employeeManager: Manager;
  department: string | null;
  jobRole: string | null;
  costCenter: string | null;
  location: string | null;
  locationId: string;
  payGroup: string | null;
  payGroupId: string;
  departmentId: string;
  costCenterId: string;
  jobRoleId: string;
  companyRoleId: string;
  role: string;
  confirmed: boolean;
}

interface EmploymentDetailsCardProps {
  details: EmploymentDetails;
  employeeId: string; // Optional, if you need to pass employee ID for the manager
  employeeName?: string; // Optional, if you need to pass employee name for the manager
  /** The employee's own view: no editing, manager changes or termination. */
  selfService?: boolean;
}

export function EmploymentDetailsCard({
  details,
  employeeId,
  employeeName = "",
  selfService = false,
}: EmploymentDetailsCardProps) {
  const items: KeyValueCardProps["items"] = [
    {
      label: "Employee #",
      value: details.employeeNumber,
      name: "employeeNumber",
      displayValue: details.employeeNumber,
    },
    {
      label: "Status",
      value: details.employmentStatus
        ? details.employmentStatus.charAt(0).toUpperCase() +
          details.employmentStatus.slice(1)
        : "N/A",
      name: "employmentStatus",
      displayValue: details.employmentStatus,
    },
    {
      label: "Start Date",
      value: details.effectiveDate
        ? format(new Date(details.effectiveDate), "PPP")
        : "N/A",
      name: "employmentStartDate",
      displayValue: details.effectiveDate,
    },
    {
      label: "Probation Ends",
      value: details.probationEndDate ? format(new Date(details.probationEndDate), "PPP") : "None",
      name: "probationEndDate",
      displayValue: details.probationEndDate,
    },
    {
      label: "Confirmed",
      value: details.confirmed ? "yes" : "no",
      name: "confirmed",
      displayValue: details.confirmed,
    },
    {
      label: "Department",
      value: details.department ?? "None",
      name: "departmentId",
      displayValue: details.departmentId,
    },
    {
      label: "Job Title",
      value: details.jobRole ?? "None",
      name: "jobRoleId",
      displayValue: details.jobRoleId,
    },
    {
      label: "Role",
      value: details.role,
      name: "companyRoleId",
      displayValue: details.companyRoleId,
    },
    {
      label: "Cost Center",
      value: details.costCenter ?? "None",
      name: "costCenterId",
      displayValue: details.costCenterId,
    },
    {
      label: "Location",
      value: details.location ?? "None",
      name: "locationId",
      displayValue: details.locationId,
    },
    {
      label: "Pay Group",
      value: details.payGroup ?? "None",
      name: "payGroupId",
      displayValue: details.payGroupId,
    },
  ];

  return (
    <>
      {selfService ? null : <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ManagerCard
          manager={details.employeeManager}
          employeeId={employeeId}
        />
        <div className="flex justify-end">
          <OffboardingAction
            employeeId={employeeId}
            employeeName={employeeName}
            employmentStatus={details.employmentStatus}
          />
        </div>
      </div>}

      <KeyValueCard
        title="Employment Details"
        items={items}
        fieldName="employee"
        employeeId={employeeId} // Assuming employeeManager has an id
        readOnly={selfService}
      />
    </>
  );
}
