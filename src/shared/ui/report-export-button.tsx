"use client";

import { Button } from "@/shared/ui/button";
import { ArrowDownIcon } from "@/shared/ui/icons";

type Props = {
  onExport: () => Promise<void> | void;
  isLoading: boolean;
  label?: string;
  endpointLabel?: string; // optional aria/context
};

export function ReportExportButton({
  onExport,
  isLoading,
  label = "Export",
  endpointLabel,
}: Props) {
  return (
    <Button
      variant="outline"
      onClick={() => onExport()}
      isLoading={isLoading}
      disabled={isLoading}
      aria-label={endpointLabel ? `Export ${endpointLabel}` : "Export"}
    >
      <ArrowDownIcon />
      {label}
    </Button>
  );
}
