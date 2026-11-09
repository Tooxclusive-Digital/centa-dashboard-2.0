"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { TrashIcon, EyeIcon } from "@/shared/ui/icons";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/shared/ui/data-table";
import { Button } from "@/shared/ui/button";
import { format } from "date-fns";
import { Avatars } from "@/shared/ui/avatars";
import { Feedback } from "@/types/performance/feedback.type";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import ViewFeedbackModal from "./ViewFeedbackModal";
import { useMemo, useState } from "react";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileRow } from "@/shared/ui/mobile-row";

type Props = {
  feedbacks: Feedback[];
  disabledAction?: boolean;
  /** An employee's own feedback: only self feedback can be deleted. */
  selfService?: boolean;
};

export default function FeedbackList({ feedbacks, disabledAction, selfService }: Props) {
  const [open, setOpen] = useState(false);
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<string | null>(
    null,
  );

  const columns: ColumnDef<Feedback>[] = [
    {
      accessorKey: "employeeName",
      header: "Employee",
      cell: ({ row }) => selfService && row.original.type === "self" ? (
        <span className="font-semibold text-ink">Your feedback</span>
      ) : (
        <div className="flex items-center gap-3">
          <div> {Avatars({ name: row.original.employeeName })}</div>

          <div className="flex flex-col">
            <Button
              variant="link"
              className="p-0 h-auto text-xmd"
              type="button"
              onClick={() => {
                setSelectedFeedbackId(row.original.id);
                setOpen(true);
              }}
            >
              {row.original.employeeName}
            </Button>
            <div className="capitalize font-medium text-xs text-muted-foreground ml-1">
              {row.original.jobRoleName || "No Job Role"}
            </div>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => (
        <span className="capitalize font-medium">
          {row.original.type.replaceAll("_", " ")}
        </span>
      ),
    },
    {
      accessorKey: "questionsCount",
      header: "# of Questions",
      cell: ({ row }) => (
        <span className="capitalize font-medium">
          {row.original.questionsCount}
        </span>
      ),
    },
    {
      accessorKey: "senderName",
      header: "Submitted By",
      cell: ({ row }) => <p>{row.original.senderName}</p>,
    },
    {
      accessorKey: "submittedAt",
      header: "Submitted On",
      cell: ({ row }) =>
        format(new Date(row.original.createdAt), "MMM d, yyyy"),
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => {
        const feedback = row.original;
        return (
          <RowActions
            actions={[
              { label: "View", icon: EyeIcon, onSelect: () => { setSelectedFeedbackId(feedback.id); setOpen(true); } },
              !disabledAction && (!selfService || feedback.type === "self") && { label: "Delete", icon: TrashIcon, destructive: true, host: <DeleteIconDialog itemId={feedback.id} type="feedback" /> },
            ]}
          />
        );
      },
    },
  ];

  const SelfServiceRow = useMemo(
    () =>
      function FeedbackMobileRow({ row }: DataTableMobileRowProps<Feedback>) {
        const item = row.original;
        const isSelf = item.type === "self";
        return (
          <MobileRow
            title={isSelf ? "Your feedback" : item.employeeName}
            subtitle={`${item.type.replaceAll("_", " ")} · ${format(new Date(item.createdAt), "d MMM yyyy")}`}
            trailing={
              <RowActions
                actions={[
                  {
                    label: "View",
                    icon: EyeIcon,
                    onSelect: () => {
                      setSelectedFeedbackId(item.id);
                      setOpen(true);
                    },
                  },
                  !disabledAction && isSelf && {
                    label: "Delete",
                    icon: TrashIcon,
                    destructive: true,
                    host: <DeleteIconDialog itemId={item.id} type="feedback" />,
                  },
                ]}
              />
            }
          />
        );
      },
    [disabledAction],
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={feedbacks}
        mobileRow={selfService ? SelfServiceRow : undefined}
      />
      {open && selectedFeedbackId && (
        <ViewFeedbackModal
          open={open}
          onClose={() => setOpen(false)}
          id={selectedFeedbackId}
        />
      )}
    </>
  );
}
