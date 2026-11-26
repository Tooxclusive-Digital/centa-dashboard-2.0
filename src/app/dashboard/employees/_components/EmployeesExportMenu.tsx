"use client";

import { useState } from "react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useToast } from "@/shared/hooks/use-toast";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Download } from "lucide-react";

import { ChevronDownIcon } from "@/shared/ui/icons";

const SCOPES = [
  { value: "current", label: "Current employees" },
  { value: "former", label: "Former employees" },
  { value: "all", label: "Everyone" },
] as const;

/** Downloads the staff list as a spreadsheet (no pay or bank details). */
export function EmployeesExportMenu() {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const download = async (scope: (typeof SCOPES)[number]["value"]) => {
    setBusy(true);
    try {
      const res = await axios.get("/api/employees/export", {
        params: { status: scope },
        responseType: "blob",
      });
      const name =
        /filename="([^"]+)"/.exec(res.headers["content-disposition"] ?? "")?.[1] ??
        `employees-${scope}.xlsx`;
      const url = URL.createObjectURL(res.data as Blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast({
        title: "The export didn’t download",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" isLoading={busy}>
          <Download size={16} />
          Export
          <ChevronDownIcon className="size-4 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[220px]">
        <DropdownMenuLabel className="text-xs font-medium text-ink-3">
          Excel file, without pay or bank details
        </DropdownMenuLabel>
        {SCOPES.map((scope) => (
          <DropdownMenuItem key={scope.value} onSelect={() => download(scope.value)}>
            {scope.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
