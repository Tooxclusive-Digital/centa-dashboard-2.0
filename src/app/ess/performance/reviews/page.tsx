"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useSession } from "next-auth/react";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { EyeIcon, PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { MobileRow } from "@/shared/ui/mobile-row";
import PageHeader from "@/shared/ui/page-header";
import { RowActions } from "@/shared/ui/row-actions";
import { StatusBadge } from "@/shared/ui/status-badge";

import ReviewEmployeeFormModal from "./_components/ReviewEmployeeFormModal";

type Appraisal = {
  id: string;
  cycleName?: string | null;
  createdAt?: string | null;
  status: "not_started" | "in_progress" | "submitted";
  submittedAt?: string | null;
  type: "self" | "peer" | "manager";
};

// A finished review of you opens read-only, so you can read and sign it.
const hrefFor = (a: Appraisal) =>
  a.type === "self"
    ? `/ess/performance/reviews/${a.id}`
    : a.status === "submitted"
      ? `/ess/performance/reviews/team/${a.id}`
      : undefined;

const columns: ColumnDef<Appraisal>[] = [
  {
    accessorKey: "cycleName",
    header: "Cycle",
    cell: ({ row }) => (
      <span className="font-semibold text-ink">{row.original.cycleName ?? "Appraisal"}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => formatDay(row.original.createdAt),
  },
  {
    accessorKey: "submittedAt",
    header: "Submitted",
    cell: ({ row }) => formatDay(row.original.submittedAt),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) => {
      const href = hrefFor(row.original);
      return (
        <RowActions
          actions={[
            href
              ? {
                  label: row.original.status === "submitted" ? "View" : "Open",
                  icon: EyeIcon,
                  href,
                }
              : null,
          ]}
        />
      );
    },
  },
];

function AppraisalMobileRow({ row }: DataTableMobileRowProps<Appraisal>) {
  const appraisal = row.original;
  return (
    <MobileRow
      title={appraisal.cycleName ?? "Appraisal"}
      subtitle={`Created ${formatDay(appraisal.createdAt)}`}
      trailing={<StatusBadge status={appraisal.status} />}
      href={hrefFor(appraisal)}
    />
  );
}

export default function EssSelfAssessmentsListPage() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [open, setOpen] = useState(false);

  const { data, isPending, refetch } = useQuery({
    queryKey: ["ess-appraisals", session?.employeeId],
    enabled: !!session?.backendTokens?.accessToken && !!session?.employeeId,
    queryFn: async () => {
      const res = await axios.get(`/api/performance-assessments/me/self/${session?.employeeId}`);
      return res.data.data as Appraisal[];
    },
  });

  return (
    <>
      <PageHeader title="Appraisals" description="View and manage your performance appraisals.">
        <Button onClick={() => setOpen(true)}>
          <PlusIcon />
          New appraisal
        </Button>
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[320px] rounded-2xl" />
      ) : !data ? (
        <LoadError message="Your appraisals didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="-mt-5">
          <DataTable
            columns={columns}
            data={data}
            mobileRow={AppraisalMobileRow}
            hideTableOnMobile
          />
        </div>
      )}

      <ReviewEmployeeFormModal open={open} setOpen={setOpen} />
    </>
  );
}
