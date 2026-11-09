"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import { FaPlug } from "react-icons/fa6";
import { Search } from "lucide-react";

import { useReport } from "@/features/reports/hooks/use-report";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlusIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";
import { formatSource } from "@/shared/utils/formatSource";
import type { Job } from "@/types/jobs.type";

const label = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export default function JobListingPage() {
  const { data: jobs, isPending, refetch } = useReport<Job[]>(["jobs"], "/api/jobs");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const statuses = useMemo(() => Array.from(new Set((jobs ?? []).map((job) => job.status))), [jobs]);
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (jobs ?? []).filter(
      (job) =>
        (status === "all" || job.status === status) &&
        (!term || job.title.toLowerCase().includes(term) || job.jobType.toLowerCase().includes(term)),
    );
  }, [jobs, search, status]);

  return (
    <>
      <PageHeader title="Jobs" description="Open roles and the people applying for them.">
        <Button variant="outline" asChild>
          <Link href="/dashboard/integrations">
            <FaPlug />
            Integrate
          </Link>
        </Button>
        <Button asChild>
          <Link href="/dashboard/recruitment/jobs/create">
            <PlusIcon />
            New job
          </Link>
        </Button>
      </PageHeader>

      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[200px] rounded-[20px]" />
          ))}
        </div>
      ) : !jobs ? (
        <LoadError message="Jobs didn’t load." onRetry={() => refetch()} />
      ) : jobs.length === 0 ? (
        <DashboardCard title="No jobs yet">
          <EmptyNote>Create a job to start receiving applications.</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <FilterPills
              label="Filter by status"
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: "All", count: jobs.length },
                ...statuses.map((value) => ({
                  value,
                  label: label(value),
                  count: jobs.filter((job) => job.status === value).length,
                })),
              ]}
            />
            <div className="w-full sm:w-72">
              <Input
                aria-label="Search jobs"
                placeholder="Search jobs"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search size={18} />}
              />
            </div>
          </div>

          {rows.length ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {rows.map((job) => (
                <Link
                  key={job.id}
                  href={
                    job.status === "draft"
                      ? `/dashboard/recruitment/jobs/edit/${job.id}`
                      : `/dashboard/recruitment/jobs/${job.id}`
                  }
                  className={cn(
                    "flex min-w-0 flex-col gap-3 rounded-[20px] border border-line-soft bg-white p-5 no-underline transition-colors hover:border-[#D3DAE0]",
                    focusRing,
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="line-clamp-2 font-display text-lg font-semibold tracking-[-0.01em] text-ink">
                      {job.title}
                    </h2>
                    <StatusBadge status={job.status as StatusBadgeProps["status"]} />
                  </div>
                  <p className="line-clamp-3 flex-1 text-sm leading-relaxed text-ink-2">{job.description}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF1F3] pt-3 text-[13px] text-ink-3">
                    <span className="capitalize">
                      {job.jobType}, {formatSource(job.employmentType)}
                    </span>
                    {job.deadlineDate ? (
                      <span>Closes {format(new Date(job.deadlineDate), "d MMM yyyy")}</span>
                    ) : null}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <DashboardCard title="No matches">
              <EmptyNote>No jobs match that search.</EmptyNote>
            </DashboardCard>
          )}
        </>
      )}
    </>
  );
}
