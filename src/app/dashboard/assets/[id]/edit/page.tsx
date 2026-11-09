"use client";

import { use } from "react";

import { useAssetsQuery } from "@/features/assets/core/hooks/use-assets-query";
import { AssetFormPage } from "@/features/assets/core/ui/asset-form";
import { FormPageFallback } from "@/shared/ui/form-page";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isPending, refetch } = useAssetsQuery();
  const asset = data?.find((item) => item.id === id);

  if (!asset) {
    return (
      <FormPageFallback
        backHref="/dashboard/assets"
        backLabel="Back to assets"
        isPending={isPending}
        message="This asset wasn’t found."
        onRetry={() => refetch()}
      />
    );
  }
  return <AssetFormPage key={asset.id} isEditing initialData={asset} id={asset.id} />;
}
