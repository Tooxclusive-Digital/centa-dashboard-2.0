"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/shared/ui/data-table";
import { Expectation } from "@/types/performance/framework.type";
import RoleCompetencyModal from "./RoleCompetencyModal";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";

interface ExpectationsListProps {
  roleTitle: string;
  roleId: string;
  expectations: Expectation[];
}

export default function ExpectationsList({
  roleTitle,
  roleId,
  expectations,
}: ExpectationsListProps) {
  const [editing, setEditing] = useState<Expectation | null>(null);


  const columns: ColumnDef<Expectation>[] = [
    {
      accessorKey: "competencyName",
      header: "Competency",
    },
    {
      accessorKey: "levelName",
      header: "Expected Level",
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <RowActions
          actions={[
            { label: "Edit", icon: PencilIcon, onSelect: () => setEditing(row.original) },
            { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteIconDialog itemId={row.original.id} type="expectation" /> },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="min-w-0 space-y-4 lg:col-span-2">
      <h3 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">Expectations for {roleTitle}</h3>
      {/* Adding is in the page header; search is the table's own. */}
      <DataTable columns={columns} data={expectations} filterPlaceholder="Search competencies" />
      {editing && (
        <RoleCompetencyModal
          open={!!editing}
          setOpen={() => setEditing(null)}
          roleId={roleId}
          initialData={editing}
        />
      )}
    </div>
  );
}
