"use client";

import { Row } from "@tanstack/react-table";
import { useRouter } from "next/navigation";

import { EyeIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";

interface PayrollTableActionProps<TData extends object> {
  row: Row<TData>;
  basePath: string;
  getId: (data: TData) => string;
}

const PayrollTableAction = <TData extends object>({
  row,
  basePath,
  getId,
}: PayrollTableActionProps<TData>) => {
  const router = useRouter();
  const id = getId(row.original);

  if (basePath !== "payroll/approvals") return null;

  return (
    <RowActions
      actions={[
        {
          label: "View",
          icon: EyeIcon,
          onSelect: () =>
            router.push(`/dashboard/payroll/reports/summary/approvals/${id}`),
        },
      ]}
    />
  );
};

export default PayrollTableAction;
