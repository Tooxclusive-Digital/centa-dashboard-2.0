"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { PencilIcon, TrashIcon } from "@/shared/ui/icons";
import { useMemo, useState } from "react";
import { DataTable } from "@/shared/ui/data-table";
import { ColumnDef } from "@tanstack/react-table";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import QuestionModal from "./QuestionModal";
import {
  Competency,
  Question,
} from "@/types/performance/question-competency.type";

export default function QuestionList({
  competency,
  allCompetencies,
  activeId,
}: {
  competency?: Competency;
  allCompetencies: Competency[];
  activeId: string | null;
}) {
  const [editing, setEditing] = useState<Question | null>(null);

  const filtered: Question[] = useMemo(() => {
    const questions =
      activeId === "all"
        ? allCompetencies.flatMap((c) =>
            c.questions.map((q) => ({ ...q, _competencyName: c.name })),
          )
        : (competency?.questions.map((q) => ({
            ...q,
            _competencyName: competency.name,
          })) ?? []);

    return questions;
  }, [activeId, allCompetencies, competency]);

  const columns: ColumnDef<Question & { _competencyName?: string }>[] = [
    {
      accessorKey: "question",
      header: "Question",
      cell: ({ row }) => (
        <div>
          <p className="font-medium mb-1 text-xmd">{row.original.question}</p>
          <p className="text-sm text-muted-foreground">
            {row.original._competencyName}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) =>
        row.original.type
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
    },
    {
      accessorKey: "isMandatory",
      header: "Mandatory",
      cell: ({ row }) => (row.original.isMandatory ? "Yes" : "No"),
    },
    {
      accessorKey: "allowNotes",
      header: "Allow Notes",
      cell: ({ row }) => (row.original.allowNotes ? "Yes" : "No"),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <RowActions
          actions={[
            { label: "Edit", icon: PencilIcon, disabled: row.original.isGlobal, onSelect: () => setEditing(row.original) },
            !row.original.isGlobal && { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteIconDialog itemId={row.original.id} type="question" /> },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="min-w-0 space-y-4 lg:col-span-2">
      {/* Adding a question is in the page header; search is the table's own. */}
      <DataTable columns={columns} data={filtered} filterPlaceholder="Search questions" />

      {editing && (
        <QuestionModal
          open={!!editing}
          setOpen={() => setEditing(null)}
          initialData={editing}
        />
      )}
    </div>
  );
}
