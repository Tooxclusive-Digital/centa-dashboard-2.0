"use client";

import type { Asset } from "@/features/assets/core/types/asset.type";
import { cn } from "@/lib/utils";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

type AssetStatus = Asset["status"];

const STATUS_TONES: Record<AssetStatus, string> = {
  available: "bg-success-soft text-success-ink",
  assigned: "bg-primary-soft text-primary",
  maintenance: "bg-warning-soft text-warning-ink",
  retired: "bg-[#F1F3F5] text-ink-2",
  lost: "bg-danger-soft text-danger-ink",
};

const STATUSES = Object.keys(STATUS_TONES) as AssetStatus[];

export default function AssetStatusSelect({
  assetId,
  status,
}: {
  assetId: string;
  status: AssetStatus;
}) {
  const update = useUpdateMutation({
    endpoint: `/api/assets/${assetId}/status`,
    successMessage: "Status updated",
    refetchKey: "assets",
  });

  return (
    <Select value={status} onValueChange={(next: AssetStatus) => update({ status: next })}>
      <SelectTrigger
        aria-label="Asset status"
        className={cn(
          "h-7 w-[124px] rounded-full border-0 px-2.5 text-[12.5px] font-semibold capitalize",
          STATUS_TONES[status],
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUSES.map((option) => (
          <SelectItem key={option} value={option} className="capitalize">
            {option}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
