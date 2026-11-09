import Link from "next/link";

import { DetailRow, formatDay } from "@/app/dashboard/performance/_components/detail-row";
import type { Asset } from "@/features/assets/core/types/asset.type";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";

export function AssetCard({ asset }: { asset: Asset }) {
  const reportHref = `/ess/assets/report?assetId=${asset.id}&assetName=${encodeURIComponent(asset.name)}`;

  return (
    <DashboardCard
      title={asset.name}
      description={asset.category}
      action={<Badge variant={asset.hasReport ? "rejected" : "outline"}>{asset.hasReport ? "Issue reported" : asset.status}</Badge>}
    >
      <dl className="flex flex-col">
        <DetailRow label="Internal ID">{asset.internalId || "–"}</DetailRow>
        <DetailRow label="Model">{asset.modelName || "–"}</DetailRow>
        <DetailRow label="Serial number">{asset.serialNumber || "–"}</DetailRow>
        <DetailRow label="Location">{asset.location || "–"}</DetailRow>
        <DetailRow label="Assigned on">{formatDay(asset.lendDate)}</DetailRow>
      </dl>
      {asset.hasReport ? null : (
        <Button variant="outline" asChild className="w-full">
          <Link href={reportHref}>Report an issue</Link>
        </Button>
      )}
    </DashboardCard>
  );
}
