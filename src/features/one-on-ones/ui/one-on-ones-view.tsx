"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { format, isValid, parseISO } from "date-fns";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { MobileRow } from "@/shared/ui/mobile-row";
import PageHeader from "@/shared/ui/page-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { StatusBadge, type StatusBadgeProps } from "@/shared/ui/status-badge";

import { useMeetings, type MeetingRow } from "../api";
import { ScheduleOneOnOneDialog } from "./schedule-dialog";

type Show = "upcoming" | "completed" | "cancelled" | "all";
type Whose = "mine" | "team";
type Cycle = { id: string; name: string; startDate: string; endDate: string };

const parse = (value: string | null | undefined) => {
  const date = value ? parseISO(value) : null;
  return date && isValid(date) ? date : null;
};

/** A meeting's time, or a dash if it can't be read, rather than failing the page. */
const meetingTime = (value: string, pattern: string) => {
  const date = parse(value);
  return date ? format(date, pattern) : "–";
};

/** Who it's with, or for one you oversee, both of them. */
const nameOf = (row: MeetingRow) =>
  row.myRole === "viewer" ? `${row.manager?.name ?? ""} with ${row.report?.name ?? ""}` : (row.withPerson?.name ?? "");

/** The review cycles, so meetings can be narrowed to one. */
function useCycles() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<Cycle[]>({
    queryKey: ["performance-cycles"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      try {
        return (await axios.get("/api/performance-cycle")).data.data ?? [];
      } catch {
        // Not everyone can read cycles; months still work.
        return [];
      }
    },
  });
}

function columns(basePath: string): ColumnDef<MeetingRow>[] {
  return [
    {
      id: "with",
      accessorFn: nameOf,
      header: "With",
      cell: ({ row }) => (
        <span className="flex items-center gap-3">
          <Avatars name={row.original.withPerson?.name ?? ""} src={row.original.withPerson?.avatarUrl ?? undefined} size="sm" />
          <Link
            href={`${basePath}/${row.original.id}`}
            className={cn("min-w-0 truncate rounded-sm font-semibold capitalize text-ink no-underline hover:text-primary", focusRing)}
          >
            {nameOf(row.original)}
          </Link>
        </span>
      ),
    },
    {
      accessorKey: "scheduledFor",
      header: "When",
      cell: ({ row }) => (
        <span className="whitespace-nowrap tabular-nums">
          {meetingTime(row.original.scheduledFor, "EEE d MMM yyyy, HH:mm")}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status as StatusBadgeProps["status"]} />,
    },
  ];
}

function mobileRowFor(basePath: string) {
  return function MeetingMobileRow({ row }: DataTableMobileRowProps<MeetingRow>) {
    return (
      <MobileRow
        title={<span className="capitalize">{nameOf(row.original)}</span>}
        subtitle={meetingTime(row.original.scheduledFor, "EEE d MMM yyyy, HH:mm")}
        trailing={<StatusBadge status={row.original.status as StatusBadgeProps["status"]} />}
        href={`${basePath}/${row.original.id}`}
      />
    );
  };
}

/**
 * Your one-to-ones, and for HR and managers those across their team, to
 * read. Filter by what's upcoming or done, whose, and a month or a review
 * cycle: there can be a lot of them.
 */
export function OneOnOnesView({ selfService = false }: { selfService?: boolean }) {
  const { data, isPending, refetch } = useMeetings();
  const { data: summary } = useApprovalsSummary();
  const { data: cycles } = useCycles();
  const [scheduling, setScheduling] = useState(false);
  const [show, setShow] = useState<Show>("upcoming");
  const [whose, setWhose] = useState<Whose>("mine");
  const [period, setPeriod] = useState("any");
  const basePath = selfService ? "/ess/performance/one-on-ones" : "/dashboard/performance/one-on-ones";

  const all = useMemo(() => data ?? [], [data]);
  const hasTeam = all.some((row) => row.myRole === "viewer");

  // Months that have meetings, newest first, for the period filter.
  const months = useMemo(() => {
    const keys = new Set<string>();
    for (const row of all) {
      const date = parse(row.scheduledFor);
      if (date) keys.add(format(date, "yyyy-MM"));
    }
    return [...keys].sort().reverse();
  }, [all]);

  const rows = useMemo(() => {
    const inPeriod = (row: MeetingRow) => {
      if (period === "any") return true;
      const date = parse(row.scheduledFor);
      if (!date) return false;
      if (period.startsWith("m:")) return format(date, "yyyy-MM") === period.slice(2);
      const cycle = cycles?.find((c) => `c:${c.id}` === period);
      if (!cycle) return true;
      const day = format(date, "yyyy-MM-dd");
      return day >= cycle.startDate.slice(0, 10) && day <= cycle.endDate.slice(0, 10);
    };
    const filtered = all.filter(
      (row) =>
        (whose === "team" ? row.myRole === "viewer" : row.myRole !== "viewer") &&
        (show === "all" || (show === "upcoming" ? row.status === "scheduled" : row.status === show)) &&
        inPeriod(row),
    );
    // Upcoming: soonest first. Everything else: newest first.
    const time = (row: MeetingRow) => parse(row.scheduledFor)?.getTime() ?? 0;
    return filtered.sort((a, b) => (show === "upcoming" ? time(a) - time(b) : time(b) - time(a)));
  }, [all, whose, show, period, cycles]);

  const counts = useMemo(() => {
    const mine = all.filter((row) => (whose === "team" ? row.myRole === "viewer" : row.myRole !== "viewer"));
    return {
      upcoming: mine.filter((row) => row.status === "scheduled").length,
      completed: mine.filter((row) => row.status === "completed").length,
      cancelled: mine.filter((row) => row.status === "cancelled").length,
      all: mine.length,
    };
  }, [all, whose]);

  const tableColumns = useMemo(() => columns(basePath), [basePath]);
  const MobileMeetingRow = useMemo(() => mobileRowFor(basePath), [basePath]);

  return (
    <>
      <PageHeader title="One-to-ones">
        {summary?.hasTeam ? (
          <Button onClick={() => setScheduling(true)}>
            <PlusIcon />
            Schedule
          </Button>
        ) : null}
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[260px] rounded-[20px]" />
      ) : !data ? (
        <LoadError message="Your one-to-ones didn’t load." onRetry={() => refetch()} />
      ) : (
        <div className="flex flex-col gap-3">
          {hasTeam ? (
            <FilterPills<Whose>
              value={whose}
              onChange={setWhose}
              label="Whose one-to-ones"
              options={[
                { value: "mine", label: "Mine" },
                { value: "team", label: "Across my team" },
              ]}
            />
          ) : null}
          {whose === "team" ? (
            <p className="text-[13px] text-ink-3">
              Held by leads in your part of the company. You can read these, not change them.
            </p>
          ) : null}
          <DataTable
            columns={tableColumns}
            data={rows}
            preserveOrder
            filterPlaceholder="Search by name"
            mobileRow={MobileMeetingRow}
            // Filters and search on one row.
            toolbarLeft={
              <FilterPills<Show>
                value={show}
                onChange={setShow}
                label="Show"
                options={[
                  { value: "upcoming", label: "Upcoming", count: counts.upcoming },
                  { value: "completed", label: "Done", count: counts.completed },
                  { value: "cancelled", label: "Cancelled", count: counts.cancelled },
                  { value: "all", label: "All", count: counts.all },
                ]}
              />
            }
            toolbarRight={
              <Select value={period} onValueChange={setPeriod}>
                <SelectTrigger aria-label="Period" className="w-full sm:w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Any time</SelectItem>
                  {months.map((month) => (
                    <SelectItem key={month} value={`m:${month}`}>
                      {format(parseISO(`${month}-01`), "MMMM yyyy")}
                    </SelectItem>
                  ))}
                  {(cycles ?? []).map((cycle) => (
                    <SelectItem key={cycle.id} value={`c:${cycle.id}`}>
                      Cycle: {cycle.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            }
          />
        </div>
      )}

      <ScheduleOneOnOneDialog open={scheduling} onOpenChange={setScheduling} basePath={basePath} />
    </>
  );
}
