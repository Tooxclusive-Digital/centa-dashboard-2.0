"use client";

import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { axiosInstance } from "@/lib/axios";
import { useToast } from "@/shared/hooks/use-toast";

/**
 * Sections HR can include. Summary is always sent by the API — a spreadsheet of
 * salary figures with nobody's name on it is worse than useless once it leaves
 * the building — so it is shown fixed rather than as a checkbox.
 */
const SECTIONS = [
  { key: "pay", label: "Pay history", hint: "Payslips, totals, final settlement" },
  { key: "statutory", label: "Statutory", hint: "YTD, pension, NHF, filings" },
  { key: "leave", label: "Leave", hint: "Balances at exit, requests taken" },
  { key: "offboarding", label: "Offboarding", hint: "Checklist, assets, notes" },
] as const;

type SectionKey = (typeof SECTIONS)[number]["key"];

export default function DownloadRecordMenu({
  employeeId,
  employeeName,
}: {
  employeeId: string;
  employeeName: string;
}) {
  const { toast } = useToast();
  const [selected, setSelected] = useState<SectionKey[]>([
    "pay",
    "statutory",
    "leave",
    "offboarding",
  ]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const toggle = (key: SectionKey) =>
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );

  const download = async () => {
    // Guard rather than assume: if the row arrives without an id the request
    // would hit /employee/undefined/record and fail server-side.
    if (!employeeId) {
      toast({
        title: "Could not download record",
        description: "This row is missing an employee reference.",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      const res = await axiosInstance.get(
        `/api/offboarding/employee/${employeeId}/record`,
        {
          params: { sections: selected.join(",") },
          responseType: "blob",
        },
      );
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `employment-record-${employeeName
        .replace(/[^a-zA-Z0-9]+/g, "-")
        .toLowerCase()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      setOpen(false);
      toast({
        title: "Record downloaded",
        description: `Employment record for ${employeeName}.`,
        variant: "success",
      });
    } catch (error) {
      console.error("Error downloading employment record:", error);
      toast({
        title: "Could not download the employment record",
        description: "Please try again, or contact support if it persists.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Download className="h-4 w-4" />
          Record
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Include in download</DropdownMenuLabel>
        <DropdownMenuSeparator />

        <div className="px-2 py-1.5 text-xs text-muted-foreground">
          Employment summary is always included
        </div>

        {SECTIONS.map((section) => (
          <DropdownMenuItem
            key={section.key}
            // Keep the menu open while ticking boxes; closing on each click
            // would make selecting four sections take four trips.
            onSelect={(e) => e.preventDefault()}
            onClick={() => toggle(section.key)}
            className="flex items-start gap-2"
          >
            <Checkbox
              checked={selected.includes(section.key)}
              className="mt-0.5"
              // The row handles the click; the box is presentational here.
              tabIndex={-1}
            />
            <div className="min-w-0">
              <div className="text-sm">{section.label}</div>
              <div className="text-xs text-muted-foreground">
                {section.hint}
              </div>
            </div>
          </DropdownMenuItem>
        ))}

        <DropdownMenuSeparator />
        <div className="p-2">
          <Button
            size="sm"
            className="w-full gap-2"
            disabled={loading}
            onClick={download}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparing…
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                Download .xlsx
              </>
            )}
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
