"use client";

import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useAssetRequestsFilters } from "../hooks/use-asset-requests-filters";
import { useAssetRequestsQuery } from "../hooks/use-asset-requests-query";
import { AssetRequestColumns } from "./asset-request-columns";

const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function AssetRequestsView() {
  const { data, isPending, refetch } = useAssetRequestsQuery();
  const { statusFilter, setStatusFilter, statusOptions, filteredRequests } =
    useAssetRequestsFilters(data);

  return (
    <>
      <PageHeader title="Asset requests" description="What employees have asked for." />

      {isPending ? (
        <Skeleton className="h-[360px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Asset requests didn’t load." onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <DashboardCard title="No asset requests yet">
          <EmptyNote>Requests from employees will show up here.</EmptyNote>
        </DashboardCard>
      ) : (
        <div className="-mt-5">
          <DataTable
            columns={AssetRequestColumns}
            data={filteredRequests}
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
