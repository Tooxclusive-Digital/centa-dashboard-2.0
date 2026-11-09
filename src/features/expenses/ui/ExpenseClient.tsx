"use client";

import { useMemo, useState } from "react";
import { LuImport } from "react-icons/lu";

import { useReport } from "@/features/reports/hooks/use-report";
import BulkUploadModal from "@/shared/ui/bulk-upload-modal";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { FilterSelect } from "@/shared/ui/filter-select";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { Expense, ExpenseColumns } from "./ExpenseColumns";
import { ExpenseModal } from "./ExpenseModal";
import { ExpenseSummaryCards } from "./ExpenseSummaryCards";

type StatusFilter = "all" | Expense["status"];

export default function ExpenseClient() {
  const [importing, setImporting] = useState(false);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [category, setCategory] = useState("all");

  const { data, isPending, refetch } = useReport<Expense[]>(["expenses"], "/api/expenses");
  const expenses = useMemo(() => data ?? [], [data]);

  const categories = useMemo(
    () => Array.from(new Set(expenses.map((expense) => expense.category))).sort(),
    [expenses],
  );
  const rows = useMemo(
    () =>
      expenses.filter(
        (expense) =>
          (status === "all" || expense.status === status) &&
          (category === "all" || expense.category === category),
      ),
    [expenses, status, category],
  );
  const count = (value: Expense["status"]) => expenses.filter((e) => e.status === value).length;

  return (
    <>
      <PageHeader title="Expenses" description="Track and approve company spending.">
        <Button variant="outline" onClick={() => setImporting(true)}>
          <LuImport />
          Import
        </Button>
        <ExpenseModal />
      </PageHeader>

      {isPending ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-[116px] rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-[360px] rounded-2xl" />
        </>
      ) : !data ? (
        <LoadError message="Expenses didn’t load." onRetry={() => refetch()} />
      ) : expenses.length === 0 ? (
        <DashboardCard title="No expenses yet">
          <EmptyNote>Add an expense or import a file to start tracking spending.</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          <ExpenseSummaryCards data={expenses} />
          <div className="-mt-5">
            <DataTable
              columns={ExpenseColumns}
              data={rows}
              filterKey="requester"
              filterPlaceholder="Search requesters"
              defaultSorting={[{ id: "submittedAt", desc: true }]}
              toolbarLeft={
                <FilterPills
                  label="Filter by status"
                  value={status}
                  onChange={setStatus}
                  options={[
                    { value: "all", label: "All", count: expenses.length },
                    { value: "requested", label: "Requested", count: count("requested") },
                    { value: "pending", label: "Pending", count: count("pending") },
                    { value: "paid", label: "Paid", count: count("paid") },
                    { value: "rejected", label: "Rejected", count: count("rejected") },
                  ]}
                />
              }
              toolbarRight={
                <FilterSelect
                  label="Category"
                  value={category}
                  onChange={setCategory}
                  allLabel="All categories"
                  options={categories}
                />
              }
            />
          </div>
        </>
      )}

      <BulkUploadModal
        isOpen={importing}
        onClose={() => setImporting(false)}
        title="Import expenses"
        endpoint="/api/expenses/bulk"
        refetchKey="expenses"
        successMessage="Expenses added"
        exampleDownloadHref="https://res.cloudinary.com/dw1ltt9iz/raw/upload/v1757585681/expenses_gtdbzn.csv"
        exampleDownloadLabel=""
      />
    </>
  );
}
