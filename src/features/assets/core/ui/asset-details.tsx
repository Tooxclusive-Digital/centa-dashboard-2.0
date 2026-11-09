"use client";

import { useState } from "react";

import { DetailRow, formatDay } from "@/app/dashboard/performance/_components/detail-row";
import type { Asset } from "@/features/assets/core/types/asset.type";
import { ReportBarChart, SINGLE_COLOR } from "@/features/reports/ui/report-charts";
import { Button } from "@/shared/ui/button";
import GenericSheet from "@/shared/ui/generic-sheet";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { calculateDepreciatedValue } from "@/shared/utils/calculateDepreciatedValue";
import { formatCurrency } from "@/shared/utils/formatCurrency";

const SERIES = [{ key: "value", label: "Value", color: SINGLE_COLOR }] as const;

/** One bar per year, ending on the same value the table shows. */
function depreciationRows(asset: Asset) {
  const price = Number(asset.purchasePrice);
  const life = Number(asset.usefulLifeYears);
  const startYear = new Date(asset.purchaseDate).getFullYear();
  if (!price || !life || Number.isNaN(startYear)) return [];

  const yearsUsed = Math.max(new Date().getFullYear() - startYear, 0);
  return Array.from({ length: Math.min(life, yearsUsed) + 1 }, (_, index) => ({
    label: String(startYear + index),
    title: String(startYear + index),
    value: Math.max(price - (price / life) * index, 0),
  }));
}

export function AssetDetailSheet({ asset }: { asset: Asset }) {
  const [isOpen, setIsOpen] = useState(false);
  const price = Number(asset.purchasePrice);
  const currentValue = asset.usefulLifeYears
    ? calculateDepreciatedValue({
        purchasePrice: price,
        purchaseDate: asset.purchaseDate,
        usefulLifeYears: Number(asset.usefulLifeYears),
      })
    : price;
  const rows = depreciationRows(asset);

  return (
    <GenericSheet
      trigger={
        <Button variant="link" className="p-0" onClick={() => setIsOpen(true)}>
          View details
        </Button>
      }
      open={isOpen}
      onOpenChange={setIsOpen}
      title={asset.name}
      description={asset.modelName || undefined}
      position="right"
    >
      <div className="mt-5 flex flex-col gap-6">
          <section>
            <h3 className="mb-2 text-sm font-semibold text-ink">Assignment</h3>
            <dl>
              <DetailRow label="Assigned to">
                <span className="capitalize">{asset.assignedTo || "Unassigned"}</span>
              </DetailRow>
              {asset.assignedEmail ? <DetailRow label="Email">{asset.assignedEmail}</DetailRow> : null}
              <DetailRow label="Location">{asset.location || "–"}</DetailRow>
              <DetailRow label="Status">
                <StatusBadge status={asset.status as StatusBadgeProps["status"]} />
              </DetailRow>
            </dl>
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-ink">Value</h3>
            <dl>
              <DetailRow label="Purchase price">{formatCurrency(price)}</DetailRow>
              <DetailRow label="Current value">{formatCurrency(currentValue)}</DetailRow>
              <DetailRow label="Depreciated">{formatCurrency(price - currentValue)}</DetailRow>
            </dl>
            {rows.length ? (
              <div className="mt-4">
                <ReportBarChart name="Asset value by year" rows={rows} series={SERIES} height={180} />
              </div>
            ) : null}
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-ink">Specifications</h3>
            <dl>
              <DetailRow label="Model">{asset.modelName || "–"}</DetailRow>
              <DetailRow label="Colour">{asset.color || "–"}</DetailRow>
              <DetailRow label="Specs">{asset.specs || "–"}</DetailRow>
              <DetailRow label="Serial number">{asset.serialNumber}</DetailRow>
              <DetailRow label="Category">{asset.category}</DetailRow>
              <DetailRow label="Manufacturer">{asset.manufacturer || "–"}</DetailRow>
              <DetailRow label="Purchase date">{formatDay(asset.purchaseDate)}</DetailRow>
              <DetailRow label="Warranty expiry">{formatDay(asset.warrantyExpiry)}</DetailRow>
            </dl>
          </section>
      </div>
    </GenericSheet>
  );
}
