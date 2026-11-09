"use client";

import { ApprovalWorkflowCard } from "@/shared/ui/approval-workflow-card";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { approverRoles, fallbackRoles } from "../config/asset-approval-roles";
import { useAssetSettingsQuery } from "../hooks/use-asset-settings-query";
import { useAssetSettingsUpdate } from "../hooks/use-asset-settings-update";

export function AssetApprovalSettingsView() {
  const { data, isPending, refetch } = useAssetSettingsQuery();
  const { updateAssetSetting } = useAssetSettingsUpdate();

  return (
    <>
      <PageHeader title="Asset settings" description="Set who approves asset requests." />
      {isPending ? (
        <Skeleton className="h-[160px] max-w-[840px] rounded-[20px]" />
      ) : !data ? (
        <LoadError message="Asset settings didn’t load." onRetry={() => refetch()} />
      ) : (
        <ApprovalWorkflowCard
          settings={data}
          approverRoles={approverRoles}
          fallbackRoles={fallbackRoles}
          save={updateAssetSetting}
        />
      )}
    </>
  );
}
