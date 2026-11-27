"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { TrashIcon } from "@/shared/ui/icons";
import { DataTable } from "@/shared/ui/data-table";
import { ColumnDef } from "@tanstack/react-table";
import { DeleteWithTwoIdsDialog } from "@/shared/ui/delete-with-two-Ids-dialog";

type Question = {
  id: string;
  question: string;
  type: string;
  isMandatory: boolean;
  competencyId: string;
  competencyName: string;
};

type Props = {
  templateId: string;
  questions: Question[];
};

export default function TemplateQuestionList({ templateId, questions }: Props) {


  const columns: ColumnDef<Question>[] = [
    {
      accessorKey: "question",
      header: "Question",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.question}</p>
          <p className="text-sm text-muted-foreground">
            {row.original.competencyName}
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
          .replace(/\b\w/g, (c) => c.toUpperCase()),
    },
    {
      accessorKey: "isMandatory",
      header: "Mandatory",
      cell: ({ row }) => (row.original.isMandatory ? "Yes" : "No"),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <RowActions
          actions={[
            {
              label: "Remove",
              icon: TrashIcon,
              destructive: true,
              host: (
                <DeleteWithTwoIdsDialog
                  id1={templateId}
                  id2={row.original.id}
                  buildEndpoint={(templateId, questionId) => `/api/templates/${templateId}/questions/${questionId}`}
                  successMessage="Question removed successfully"
                  refetchKey="template-questions"
                />
              ),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className="min-w-0 space-y-4 lg:col-span-2">
      {/* Assigning is in the page header; search is the table's own. */}

      <DataTable columns={columns} data={questions} filterPlaceholder="Search questions" />

    </div>
  );
}
