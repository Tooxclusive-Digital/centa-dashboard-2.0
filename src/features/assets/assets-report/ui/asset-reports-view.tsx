"use client";

import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useAssetReportsFilters } from "../hooks/use-asset-reports-filters";
import { useAssetReportsQuery } from "../hooks/use-asset-reports-query";
import { AssetReportColumns } from "./asset-report-columns";

const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function AssetReportsView() {
  const { data, isPending, refetch } = useAssetReportsQuery();
  const { statusFilter, setStatusFilter, statusOptions, filteredReports } =
    useAssetReportsFilters(data);

  return (
    <>
      <PageHeader title="Asset health" description="Issues, damage and losses reported by employees." />

      {isPending ? (
        <Skeleton className="h-[360px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Asset reports didn’t load." onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <DashboardCard title="No reports yet">
          <EmptyNote>Issues reported by employees will show up here.</EmptyNote>
        </DashboardCard>
      ) : (
        <div className="-mt-5">
          <DataTable
            columns={AssetReportColumns}
            data={filteredReports}
            filterKey="employeeName"
            filterPlaceholder="Search employees"
            toolbarLeft={
              <FilterPills
                label="Filter by status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "all", label: "All", count: data.length },
                  ...statusOptions.map((status) => ({
                    value: status,
                    label: label(status),
                    count: data.filter((item) => item.status === status).length,
                  })),
                ]}
              />
            }
          />
        </div>
      )}
    </>
  );
}
