"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { TrashIcon } from "@/shared/ui/icons";
import { useState, useMemo } from "react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { FaQuestionCircle } from "react-icons/fa";
import { DataTable } from "@/shared/ui/data-table";
import { ColumnDef } from "@tanstack/react-table";
import { FaCirclePlus } from "react-icons/fa6";
import AssignQuestionsModal from "./AssignQuestionsModal";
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
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    return questions.filter((q) =>
      q.question.toLowerCase().includes(search.toLowerCase()),
    );
  }, [search, questions]);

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
      <div className="flex justify-between items-center">
        <Input
          placeholder="Search questions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<FaQuestionCircle />}
          className="w-[400px]"
        />
        <Button onClick={() => setOpen(true)}>
          <FaCirclePlus className="mr-2" /> Assign Questions
        </Button>
      </div>

      <DataTable showSearch={false} columns={columns} data={filtered} />

      <AssignQuestionsModal
        open={open}
        setOpen={setOpen}
        templateId={templateId}
      />
    </div>
  );
}
