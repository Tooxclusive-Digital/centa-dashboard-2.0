"use client";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { toast } from "sonner";
import type { AssetSettingsUpdateKey } from "../types/asset-settings.type";

export function useAssetSettingsUpdate() {
  const axiosAuth = useAxiosAuth();

  const updateAssetSetting = async (
    key: AssetSettingsUpdateKey,
    value: boolean | string[],
    onErrorRevert?: () => void,
  ) => {
    try {
      await axiosAuth.patch("/api/asset-settings/update-asset-setting", {
        key,
        value,
      });

      toast.success("Setting saved");
      return true;
    } catch {
      toast.error("That didn’t save. Try again.");
      onErrorRevert?.();
      return false;
    }
  };

  return { updateAssetSetting };
}
