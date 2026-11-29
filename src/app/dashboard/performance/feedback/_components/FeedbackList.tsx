"use client";

import { RowActions } from "@/shared/ui/row-actions";
import { TrashIcon, EyeIcon } from "@/shared/ui/icons";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/shared/ui/data-table";
import { format } from "date-fns";
import { Avatars } from "@/shared/ui/avatars";
import { Feedback } from "@/types/performance/feedback.type";
import { DeleteIconDialog } from "@/shared/ui/delete-icon-dialog";
import Link from "next/link";
import { useMemo } from "react";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileRow } from "@/shared/ui/mobile-row";
import { KIND_LABELS } from "@/features/feedback/api";

type Props = {
  feedbacks: Feedback[];
  disabledAction?: boolean;
  /** An employee's own feedback: only self feedback can be deleted. */
  selfService?: boolean;
};

export default function FeedbackList({ feedbacks, disabledAction, selfService }: Props) {
  const base = selfService ? "/ess/performance/feedback" : "/dashboard/performance/feedback";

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
            <Link
              href={`${base}/${row.original.id}`}
              className="text-sm font-semibold capitalize text-ink no-underline hover:text-primary"
            >
              {row.original.employeeName}
            </Link>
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
        <span className="flex flex-col">
          <span className="capitalize font-medium">
            {row.original.type.replaceAll("_", " ")}
          </span>
          {row.original.kind ? (
            <span className="text-[13px] text-ink-3">
              {KIND_LABELS[row.original.kind]}
              {row.original.goalTitle ? ` on “${row.original.goalTitle}”` : ""}
            </span>
          ) : null}
        </span>
      ),
    },
    {
      accessorKey: "questionsCount",
      header: "# of Questions",
      cell: ({ row }) => (
        <span className="capitalize font-medium">
          {row.original.kind ? "–" : row.original.questionsCount}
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
              { label: "View", icon: EyeIcon, href: `${base}/${feedback.id}` },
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
            subtitle={`${item.kind ? KIND_LABELS[item.kind] : item.type.replaceAll("_", " ")} · ${format(new Date(item.createdAt), "d MMM yyyy")}`}
            trailing={
              <RowActions
                actions={[
                  { label: "View", icon: EyeIcon, href: `${base}/${item.id}` },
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
    [disabledAction, base],
  );

  return (
    <>
      <DataTable
        columns={columns}
        data={feedbacks}
        mobileRow={selfService ? SelfServiceRow : undefined}
      />
    </>
  );
}
