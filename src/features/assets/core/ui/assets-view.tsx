"use client";

import { useState } from "react";
import Link from "next/link";
import { LuImport } from "react-icons/lu";

import BulkUploadModal from "@/shared/ui/bulk-upload-modal";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { FilterSelect } from "@/shared/ui/filter-select";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useAssetsFilters } from "../hooks/use-assets-filters";
import { useAssetsQuery } from "../hooks/use-assets-query";
import { AssetColumns } from "./asset-columns";

const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export function AssetsView() {
  const [importing, setImporting] = useState(false);
  const { data, isPending, refetch } = useAssetsQuery();
  const {
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    locationFilter,
    setLocationFilter,
    statusOptions,
    categoryOptions,
    locationOptions,
    filteredAssets,
  } = useAssetsFilters(data);

  return (
    <>
      <PageHeader title="Assets" description="Laptops, phones and other company equipment.">
        <Button variant="outline" onClick={() => setImporting(true)}>
          <LuImport />
          Import
        </Button>
        <Button asChild>
          <Link href="/dashboard/assets/new">
            <PlusIcon />
            Add asset
          </Link>
        </Button>
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[420px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Assets didn’t load." onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <DashboardCard title="No assets yet">
          <EmptyNote>Add an asset or import a file to start tracking equipment.</EmptyNote>
        </DashboardCard>
      ) : (
        <div className="-mt-5">
          <DataTable
            columns={AssetColumns}
            data={filteredAssets}
            filterKey="name"
            filterPlaceholder="Search assets"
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
                    count: data.filter((asset) => asset.status === status).length,
                  })),
                ]}
              />
            }
            toolbarRight={
              <>
                <FilterSelect
                  label="Category"
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  allLabel="All categories"
                  options={categoryOptions}
                />
                <FilterSelect
                  label="Location"
                  value={locationFilter}
                  onChange={setLocationFilter}
                  allLabel="All locations"
                  options={locationOptions}
                />
              </>
            }
          />
        </div>
      )}

      <BulkUploadModal
        isOpen={importing}
        onClose={() => setImporting(false)}
        title="Import assets"
        endpoint="/api/assets/bulk"
        refetchKey="assets"
        successMessage="Assets added"
        exampleDownloadHref="https://res.cloudinary.com/dw1ltt9iz/raw/upload/v1757585685/assets_furiv2.csv"
        exampleDownloadLabel=""
      />
    </>
  );
}
