"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import type { ColumnDef } from "@tanstack/react-table";
import type { officeLocation } from "@/types/location.type";
import { DeleteOfficeLocationDialog } from "./DeleteOfficeLocationDialog";
import { Badge } from "@/shared/ui/badge";
import { savedPin } from "../lib/position";


export const officeLocationsColumns: ColumnDef<officeLocation>[] = [
  { accessorKey: "name", header: "Location Name" },

  {
    accessorKey: "locationType",
    header: "Type",
    cell: ({ row }) => {
      const type = row.original.locationType;

      return (
        <Badge
          variant={
            type === "OFFICE"
              ? "approved"
              : type === "REMOTE"
                ? "ongoing"
                : "outline"
          }
        >
          {type}
        </Badge>
      );
    },
  },

  { accessorKey: "country", header: "Country" },
  { accessorKey: "city", header: "City" },
  { accessorKey: "state", header: "State" },

  {
    id: "pin",
    header: "Clock-in pin",
    cell: ({ row }) => {
      const pin = savedPin(row.original);
      return pin ? (
        <span className="tabular-nums">
          {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
        </span>
      ) : (
        <Badge variant="pending">No pin</Badge>
      );
    },
  },

  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => {
      const loc = row.original;
      return (
        <RowActions
          actions={[
            {
              label: "Edit",
              icon: PencilIcon,
              href: `/dashboard/org/structure/offices/${loc.id}/edit`,
            },
            { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteOfficeLocationDialog id={loc.id} name={loc.name} /> },
          ]}
        />
      );
    },
  },
];
