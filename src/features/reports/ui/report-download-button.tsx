"use client";

import { useSession } from "next-auth/react";
import { BiExport } from "react-icons/bi";

import { Button } from "@/shared/ui/button";
import { useDownloadFile } from "@/shared/utils/useDownloadFile";

export function ReportDownloadButton({
  path,
  label = "Export",
}: {
  path: string;
  label?: string;
}) {
  const { data: session } = useSession();
  const { download, isLoading } = useDownloadFile(session?.backendTokens?.accessToken);

  return (
    <Button variant="outline" onClick={() => download(path)} isLoading={isLoading} disabled={isLoading}>
      <BiExport />
      {label}
    </Button>
  );
}
