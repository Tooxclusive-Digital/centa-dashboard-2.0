"use client";

import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { moneyColumn } from "@/features/reports/ui/report-columns";
import { Avatars } from "@/shared/ui/avatars";
import { DataTable } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { ExternalLinkIcon, PencilIcon, SendIcon } from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";
import { SortHeader } from "@/shared/ui/sort-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import type { OfferLetter } from "@/types/offer.type";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";

/** The ⋯ menu for one offer. Sending is per offer, so it lives here. */
function OfferActions({ offer }: { offer: OfferLetter }) {
  const sendOffer = useCreateMutation({
    endpoint: `/api/offers/${offer.id}/send`,
    successMessage: "Offer sent",
    refetchKey: "offers",
  });
  return (
    <RowActions
      actions={[
        {
          label: "Edit",
          icon: PencilIcon,
          href: `/dashboard/recruitment/offers/edit?offerId=${offer.id}`,
        },
        offer.letterUrl
          ? { label: "View offer letter", icon: ExternalLinkIcon, href: offer.letterUrl, external: true }
          : null,
        offer.signedLetterUrl
          ? { label: "View signed letter", icon: ExternalLinkIcon, href: offer.signedLetterUrl, external: true }
          : null,
        offer.status === "pending" && {
          label: "Send offer",
          icon: SendIcon,
          skipRowClick: true,
          onSelect: () => void sendOffer({ email: offer.candidateEmail }),
        },
      ]}
    />
  );
}

const columns: ColumnDef<OfferLetter>[] = [
  {
    accessorKey: "candidateFullName",
    header: ({ column }) => <SortHeader column={column} label="Candidate" />,
    cell: ({ row }) => (
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatars name={row.original.candidateFullName} size="sm" />
        <div className="min-w-0">
          <p className="truncate font-medium capitalize text-ink">{row.original.candidateFullName}</p>
          <p className="truncate text-[13px] text-ink-3">{row.original.candidateEmail}</p>
        </div>
      </div>
    ),
  },
  { accessorKey: "jobTitle", header: ({ column }) => <SortHeader column={column} label="Job" /> },
  moneyColumn<OfferLetter>("salary", "Salary"),
  {
    accessorKey: "startDate",
    header: ({ column }) => <SortHeader column={column} label="Start date" />,
    cell: ({ row }) => <span className="whitespace-nowrap">{formatDay(row.original.startDate)}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status as StatusBadgeProps["status"]} />,
  },
  {
    id: "actions",
    enableHiding: false,
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => <OfferActions offer={row.original} />,
  },
];

export default function OfferLettersTable({ data }: { data: OfferLetter[] }) {
  const [status, setStatus] = useState("all");
  const rows = useMemo(
    () => (status === "all" ? data : data.filter((offer) => offer.status === status)),
    [data, status],
  );
  const count = (value: string) => data.filter((offer) => offer.status === value).length;

  return (
    <DataTable
      columns={columns}
      data={rows}
      filterKey="candidateFullName"
      filterPlaceholder="Search candidates"
      toolbarLeft={
        <FilterPills
          label="Filter by status"
          value={status}
          onChange={setStatus}
          options={[
            { value: "all", label: "All", count: data.length },
            { value: "pending", label: "Pending", count: count("pending") },
            { value: "sent", label: "Sent", count: count("sent") },
            { value: "signed", label: "Signed", count: count("signed") },
          ]}
        />
      }
    />
  );
}
