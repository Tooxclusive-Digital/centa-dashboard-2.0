"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useSession } from "next-auth/react";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { CheckCircleIcon, ClockIcon, PencilIcon, PlusIcon, WalletIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatTile } from "@/shared/ui/stat-tile";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { formatCurrency } from "@/shared/utils/formatCurrency";
import { Loan } from "@/types/loans.type";

import EditLoanModal from "./EditLoanModal";
import LoanModal from "./LoanModal";
import SalaryAdvanceSettings from "./SalaryAdvanceSettings";

type LoanHistory = {
  id: string;
  employee: string;
  action: string;
  reason: string | null;
  actionBy: string;
  createdAt: string;
};

const sumOf = (loans: Loan[], pick: (loan: Loan) => string | number) =>
  loans.reduce((total, loan) => total + Number(pick(loan)), 0);

function LoanHistoryTab() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const { data, isPending, refetch } = useQuery<LoanHistory[]>({
    queryKey: ["loanHistory"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async () => {
      const res = await axios.get("/api/salary-advance/history");
      return res.data.data;
    },
  });

  const columns: ColumnDef<LoanHistory>[] = [
    {
      accessorKey: "employee",
      header: ({ column }) => <SortHeader column={column} label="Employee" />,
      cell: ({ row }) => <span className="font-semibold text-ink">{row.original.employee}</span>,
    },
    {
      accessorKey: "action",
      header: "Action",
      cell: ({ row }) => (
        <StatusBadge status={row.original.action as StatusBadgeProps["status"]} />
      ),
    },
    { accessorKey: "reason", header: "Reason", cell: ({ row }) => row.original.reason || "–" },
    {
      accessorKey: "actionBy",
      header: "Action by",
      cell: ({ row }) => (row.original.actionBy === "super_admin" ? "Super admin" : "Admin"),
    },
    {
      accessorKey: "createdAt",
      header: ({ column }) => <SortHeader column={column} label="Date" />,
      cell: ({ row }) => formatDay(row.original.createdAt),
    },
  ];

  if (isPending) return <Skeleton className="h-[280px] rounded-2xl" />;
  if (!data) return <LoadError message="History didn’t load." onRetry={() => refetch()} />;
  return <DataTable columns={columns} data={data} />;
}

export default function LoansPage({ loans }: { loans: Loan[] }) {
  const [adding, setAdding] = useState(false);
  const [editingLoan, setEditingLoan] = useState<Loan | null>(null);

  // Being repaid: approved, and not yet paid off.
  const repaying = loans.filter((loan) => loan.status === "approved" || loan.status === "ongoing");
  // The Ongoing tab also shows requests waiting for review. Rejected ones are
  // in History.
  const ongoing = loans.filter((loan) => loan.status === "pending" || repaying.includes(loan));
  const settled = loans.filter((loan) => loan.status === "paid");

  const columns = useMemo<ColumnDef<Loan>[]>(
    () => [
      {
        accessorKey: "employeeName",
        header: ({ column }) => <SortHeader column={column} label="Employee" />,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{row.original.employeeName}</p>
            <p className="truncate text-[13px] text-ink-3">{row.original.name}</p>
          </div>
        ),
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => formatCurrency(Number(row.original.amount)),
      },
      {
        accessorKey: "totalPaid",
        header: "Repaid",
        cell: ({ row }) => formatCurrency(Number(row.original.totalPaid)),
      },
      {
        accessorKey: "outstandingBalance",
        header: "Outstanding",
        cell: ({ row }) => formatCurrency(Number(row.original.outstandingBalance)),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge status={row.original.status as StatusBadgeProps["status"]} />
        ),
      },
      {
        id: "progress",
        header: "Progress",
        cell: ({ row }) => {
          const amount = Number(row.original.amount);
          const percent = amount
            ? Math.min(Math.round((Number(row.original.totalPaid) / amount) * 100), 100)
            : 0;
          return (
            <div className="flex w-32 items-center gap-2.5">
              <div
                role="progressbar"
                aria-label={`${row.original.employeeName} repayment`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="h-1.5 flex-1 overflow-hidden rounded-full bg-fill"
              >
                <div className="h-1.5 rounded-full bg-brand-core" style={{ width: `${percent}%` }} />
              </div>
              <span className="w-9 text-right text-[13px] font-semibold tabular-nums text-ink">
                {percent}%
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <RowActions
            actions={[
              { label: "Edit", icon: PencilIcon, onSelect: () => setEditingLoan(row.original) },
            ]}
          />
        ),
      },
    ],
    [],
  );

  return (
    <>
      <PageHeader title="Salary advance" description="Manage salary advances for employees.">
        <Button onClick={() => setAdding(true)}>
          <PlusIcon />
          Add request
        </Button>
      </PageHeader>

      <section
        aria-label="Salary advance totals"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5"
      >
        <StatTile
          icon={<WalletIcon />}
          label="Outstanding"
          value={formatCurrency(sumOf(repaying, (loan) => loan.outstandingBalance))}
        />
        <StatTile icon={<ClockIcon />} label="Ongoing advances" value={repaying.length} />
        <StatTile
          icon={<CheckCircleIcon />}
          label="Repaid to date"
          value={formatCurrency(sumOf(loans, (loan) => loan.totalPaid))}
        />
      </section>

      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Ongoing</TabsTrigger>
          <TabsTrigger value="paid">Settled</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="mt-0">
          <DataTable columns={columns} data={ongoing} filterKey="employeeName" filterPlaceholder="Search by employee" />
        </TabsContent>
        <TabsContent value="paid" className="mt-0">
          <DataTable columns={columns} data={settled} filterKey="employeeName" filterPlaceholder="Search by employee" />
        </TabsContent>
        <TabsContent value="history" className="mt-5">
          <LoanHistoryTab />
        </TabsContent>
        <TabsContent value="settings" className="mt-5">
          <SalaryAdvanceSettings />
        </TabsContent>
      </Tabs>

      <LoanModal isOpen={adding} onClose={() => setAdding(false)} />
      <EditLoanModal
        isOpen={editingLoan !== null}
        onClose={() => setEditingLoan(null)}
        editingLoan={editingLoan}
        isEditing={editingLoan !== null}
      />
    </>
  );
}
