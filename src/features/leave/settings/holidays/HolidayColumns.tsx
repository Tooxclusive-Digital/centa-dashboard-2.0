import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { ColumnDef } from "@tanstack/react-table";
import { HolidayModal } from "./HolidayModal";
import { Holiday } from "@/types/holiday.type"; // Replace with correct type path
import { format } from "date-fns";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";

export const HolidayColumns: ColumnDef<Holiday>[] = [
  {
    accessorKey: "name",
    header: "Holiday name",
    cell: ({ row }) => (
      <span className="capitalize font-medium">{row.original.name}</span>
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => (
      <span>{format(new Date(row.original.date), "d MMM yyyy")}</span>
    ),
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }) => <span className="capitalize">{row.original.type}</span>,
  },
  {
    accessorKey: "country",
    header: "Country",
    cell: ({ row }) => <span>{row.original.country || "—"}</span>,
  },
  {
    accessorKey: "source",
    header: "Source",
    cell: ({ row }) => (
      <span className="text-ink-3">{row.original.source}</span>
    ),
  },
  {
    accessorKey: "createdAt",
    header: "Created at",
    cell: ({ row }) => (
      <span>{format(new Date(row.original.createdAt), "d MMM yyyy")}</span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => (
      <RowActions
        actions={[
          { label: "Edit", icon: PencilIcon, host: <HolidayModal isEditing initialData={row.original} id={row.original.id} /> },
          { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteIconDialog itemId={row.original.id} type="holidays" /> },
        ]}
      />
    ),
  },
];
