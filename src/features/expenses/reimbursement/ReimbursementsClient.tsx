"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import EmptyState from "@/shared/ui/empty-state";
import { FilterPills, type FilterPill } from "@/shared/ui/filter-pills";
import { PlusIcon, ReceiptIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { MobileRow } from "@/shared/ui/mobile-row";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";
import { StatusBadge } from "@/shared/ui/status-badge";

import { useReimbursements } from "../hooks/use-reimbursements";
import {
  reimbursementAmount,
  reimbursementsColumns,
  statusOf,
  type Reimbursement,
} from "./reimbursementsColumns";

type Filter = "all" | "pending" | "rejected" | "paid";

function ReimbursementMobileRow({ row }: DataTableMobileRowProps<Reimbursement>) {
  const item = row.original;
  return (
    <MobileRow
      title={item.purpose}
      subtitle={`${item.category || "Other"} · ${formatDay(item.createdAt)}`}
      trailing={<StatusBadge status={statusOf(item)} />}
      details={[{ label: "Amount", value: reimbursementAmount(item) }]}
      href={`/ess/reimbursements/${item.id}`}
    />
  );
}

export default function ReimbursementsClient() {
  const [filter, setFilter] = useState<Filter>("all");
  const query = useReimbursements();
  const items = useMemo(() => (query.data ?? []) as Reimbursement[], [query.data]);

  const count = (status: Filter) =>
    items.filter((item) => item.status.toLowerCase() === status).length;
  const options: FilterPill<Filter>[] = [
    { value: "all", label: "All", count: items.length },
    { value: "pending", label: "Pending", count: count("pending") },
    { value: "rejected", label: "Rejected", count: count("rejected") },
    { value: "paid", label: "Paid", count: count("paid") },
  ];

  return (
    <>
      <PageHeader title="Reimbursements" description="Claim expenses and track your requests.">
        <Button asChild>
          <Link href="/ess/reimbursements/request">
            <PlusIcon />
            New request
          </Link>
        </Button>
      </PageHeader>

      {query.isLoading ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : query.isError ? (
        <LoadError message="Your reimbursements didn’t load." onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <SectionCard>
          <EmptyState
            title="No reimbursements yet"
            description="Expenses you claim will show up here."
            icon={<ReceiptIcon className="size-14" />}
          />
        </SectionCard>
      ) : (
        <div className="-mt-5">
          <DataTable
            columns={reimbursementsColumns}
            data={filter === "all" ? items : items.filter((i) => i.status.toLowerCase() === filter)}
            mobileRow={ReimbursementMobileRow}
            hideTableOnMobile
            toolbarLeft={
              <FilterPills
                value={filter}
                onChange={setFilter}
                options={options}
                label="Filter by status"
              />
            }
          />
        </div>
      )}
    </>
  );
}
