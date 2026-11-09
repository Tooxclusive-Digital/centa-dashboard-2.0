import type { ChainStep } from "@/shared/ui/approval-steps-editor";

export type AssetSettings = {
  multiLevelApproval: boolean;
  approverChain: ChainStep[];
  fallbackRoles?: string[];
};

export type AssetSettingsUpdateKey =
  | "multi_level_approval"
  | "approver_chain"
  | "approval_fallback";

export type AssetSettingsRoleOption = {
  label: string;
  value: string;
};
