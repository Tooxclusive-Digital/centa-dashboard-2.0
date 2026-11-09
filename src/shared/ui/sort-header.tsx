"use client";

import type { Column } from "@tanstack/react-table";

import { Button } from "@/shared/ui/button";
import { ChevronUpDown } from "@/shared/ui/chevron-up-down";

/** Table header button that toggles sorting on its column. */
export function SortHeader<TData>({
  column,
  label,
}: {
  column: Column<TData, unknown>;
  label: string;
}) {
  return (
    <Button
      variant="ghost"
      className="px-0 hover:bg-transparent"
      onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
    >
      {label}
      <ChevronUpDown />
    </Button>
  );
}
