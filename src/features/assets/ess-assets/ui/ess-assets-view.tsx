"use client";

import Link from "next/link";

import type { Asset } from "@/features/assets/core/types/asset.type";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import EmptyState from "@/shared/ui/empty-state";
import { BoxIcon, PlusIcon } from "@/shared/ui/icons";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";

import { useEssAssetRequestsQuery } from "../hooks/use-ess-asset-requests-query";
import { useEssAssetsQuery } from "../hooks/use-ess-assets-query";
import { AssetCard } from "./asset-card";
import { AssetRequestMobileRow, essAssetsColumns } from "./ess-assets-column";

export function EssAssetsView() {
  const { data: assets = [], isLoading: loadingAssets } = useEssAssetsQuery();
  const { data: requests = [], isLoading: loadingRequests } = useEssAssetRequestsQuery();

  return (
    <>
      <PageHeader title="Assets" description="What’s assigned to you and what you’ve requested.">
        <Button asChild>
          <Link href="/ess/assets/request">
            <PlusIcon />
            New request
          </Link>
        </Button>
      </PageHeader>

      {loadingAssets || loadingRequests ? (
        <Skeleton className="h-[280px] rounded-[20px]" />
      ) : (
        <>
          {assets.length === 0 ? (
            <SectionCard>
              <EmptyState
                title="No assets assigned"
                description="Equipment assigned to you will show up here."
                icon={<BoxIcon className="size-14" />}
              />
            </SectionCard>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {assets.map((asset: Asset) => (
                <AssetCard key={asset.id} asset={asset} />
              ))}
            </div>
          )}

          {requests.length > 0 ? (
            <section aria-labelledby="asset-requests">
              <h2
                id="asset-requests"
                className="font-display text-lg font-semibold tracking-[-0.01em] text-ink"
              >
                Your requests
              </h2>
              <DataTable
                columns={essAssetsColumns}
                data={requests}
                mobileRow={AssetRequestMobileRow}
                hideTableOnMobile
              />
            </section>
          ) : null}
        </>
      )}
    </>
  );
}
