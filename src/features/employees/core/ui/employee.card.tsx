import React from "react";

import { Employee } from "@/types/employees.type";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { cn } from "@/lib/utils";
import { ReceiptIcon, UsersIcon, WalletIcon } from "@/shared/ui/icons";
import { StatTile } from "@/shared/ui/stat-tile";

/** Headcount / monthly salary (/ deductions) summary tiles. */
export const EmployeesCards = ({
  data = [],
  deductions,
}: {
  data: Employee[] | undefined;
  deductions?: number;
}) => {
  const totalEmployees = data.length;
  const totalSalary = data.reduce(
    (acc, curr) => acc + (curr?.annualGross || 0),
    0,
  );

  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2",
        deductions ? "lg:grid-cols-3" : "lg:max-w-[720px]",
      )}
    >
      <StatTile
        icon={<UsersIcon />}
        label="Total employees"
        value={totalEmployees}
      />
      <StatTile
        icon={<WalletIcon />}
        label="Monthly salary"
        value={formatCurrency(totalSalary / 12)}
      />
      {deductions ? (
        <StatTile
          icon={<ReceiptIcon />}
          label="Total deductions"
          value={formatCurrency(deductions)}
        />
      ) : null}
    </div>
  );
};
