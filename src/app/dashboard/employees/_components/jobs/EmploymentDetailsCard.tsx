// src/components/EmploymentDetailsCard.tsx
import React from "react";
import { format } from "date-fns";
import { KeyValueCard, KeyValueCardProps } from "./KeyValueCard";
import { ManagerCard, Manager } from "./ManagerCard";
import { MdExitToApp } from "react-icons/md";
import { Button } from "@/shared/ui/button";
import Link from "next/link";

export interface EmploymentDetails {
  employeeNumber: string;
  employmentStatus: string;
  effectiveDate: string;
  probationEndDate: string;
  employeeManager: Manager;
  department: string;
  jobRole: string;
  costCenter: string;
  location: string;
  locationId: string;
  payGroup: string;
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
      value: format(new Date(details.probationEndDate), "PPP"),
      name: "probationEndDate",
      displayValue: format(new Date(details.probationEndDate), "PPP"),
    },
    {
      label: "Confirmed",
      value: details.confirmed ? "yes" : "no",
      name: "confirmed",
      displayValue: details.confirmed,
    },
    {
      label: "Department",
      value: details.department,
      name: "departmentId",
      displayValue: details.departmentId,
    },
    {
      label: "Job Title",
      value: details.jobRole,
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
      value: details.costCenter,
      name: "costCenterId",
      displayValue: details.costCenterId,
    },
    {
      label: "Location",
      value: details.location,
      name: "locationId",
      displayValue: details.locationId,
    },
    {
      label: "Pay Group",
      value: details.payGroup,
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
        <div className="flex  justify-end">
          <Link
            href={`/dashboard/employees/offboarding/begin?employeeId=${employeeId}&employeeName=${encodeURIComponent(
              employeeName,
            )}`}
          >
            <Button variant={"destructive"}>
              <MdExitToApp />
              Terminate
            </Button>
          </Link>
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
