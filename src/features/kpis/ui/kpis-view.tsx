"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useSession } from "next-auth/react";

import { formatDay } from "@/app/dashboard/performance/_components/detail-row";
import { useApprovalsSummary } from "@/features/approvals/hooks/use-approvals";
import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { FilterPills } from "@/shared/ui/filter-pills";
import { focusRing } from "@/shared/ui/focus-ring";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { MobileRow } from "@/shared/ui/mobile-row";
import PageHeader from "@/shared/ui/page-header";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import { KPI_STATUS_LABELS, kpiSummary, type Kpi, type KpiStatus } from "../kpi";
import { KpiStatusBadge } from "./kpi-status-badge";

type Scope = "mine" | "team";
type Show = "all" | KpiStatus;

export type KpiRow = {
  id: string;
  title: string;
  dueDate: string | null;
  status: string | null;
  progress: number;
  kpi: Kpi;
  objectiveTitle: string | null;
  employeeId: string;
  employee: string;
  avatarUrl: string | null;
  jobRoleName: string | null;
};

type KpisResponse = {
  cycleId: string | null;
  cycles: { id: string; name: string; startDate: string; endDate: string }[];
  tasks: KpiRow[];
};

function useKpis(scope: Scope, cycleId: string | null) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery<KpisResponse>({
    queryKey: ["kpis", scope, cycleId],
    enabled: Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => {
      const params = new URLSearchParams({ scope });
      if (cycleId) params.set("cycleId", cycleId);
      return (await axios.get(`/api/performance-goals/kpis?${params}`)).data.data;
    },
  });
}

/** A met target reads as achieved, whatever the date. */
const statusOf = (row: KpiRow): KpiStatus => (row.status === "completed" ? "achieved" : row.kpi.status);

function Meter({ row }: { row: KpiRow }) {
  const percent = Math.min(Math.max(row.kpi.achievement, 0), 100);
  return (
    <span className="flex min-w-40 flex-col gap-1.5">
      <span className="text-sm font-semibold tabular-nums text-ink">{kpiSummary(row.kpi, true)}</span>
      <span className="flex items-center gap-2">
        <span
          role="progressbar"
          aria-label={`${row.title}: ${row.kpi.achievement}% of target`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-1.5 flex-1 overflow-hidden rounded-full bg-fill"
        >
          <span className="block h-1.5 rounded-full bg-brand-core" style={{ width: `${percent}%` }} />
        </span>
        <span className="w-10 text-right text-[13px] font-semibold tabular-nums text-ink-2">
          {row.kpi.achievement}%
        </span>
      </span>
    </span>
  );
}

function columns(taskPath: string, scope: Scope): ColumnDef<KpiRow>[] {
  const person: ColumnDef<KpiRow> = {
    id: "employee",
    accessorKey: "employee",
    header: "Person",
    cell: ({ row }) => (
      <span className="flex items-center gap-3">
        <Avatars name={row.original.employee} src={row.original.avatarUrl ?? undefined} size="sm" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate font-semibold text-ink">{row.original.employee}</span>
          {row.original.jobRoleName ? (
            <span className="truncate text-[13px] text-ink-3">{row.original.jobRoleName}</span>
          ) : null}
        </span>
      </span>
    ),
  };
  return [
    ...(scope === "team" ? [person] : []),
    {
      id: "title",
      accessorKey: "title",
      header: "KPI",
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col">
          <Link
            href={`${taskPath}/${row.original.id}`}
            className={cn("truncate rounded-sm font-semibold text-ink no-underline hover:text-primary", focusRing)}
          >
            {row.original.title}
          </Link>
          {row.original.objectiveTitle ? (
            <span className="truncate text-[13px] text-ink-3">{row.original.objectiveTitle}</span>
          ) : null}
        </span>
      ),
    },
    {
      id: "figure",
      accessorFn: (row) => row.kpi.achievement,
      header: "Figure so far",
      cell: ({ row }) => <Meter row={row.original} />,
    },
    {
      id: "status",
      accessorFn: statusOf,
      header: "Status",
      cell: ({ row }) => <KpiStatusBadge status={statusOf(row.original)} />,
    },
    {
      id: "due",
      accessorFn: (row) => row.dueDate ?? "",
      header: "Due",
      cell: ({ row }) => <span className="whitespace-nowrap tabular-nums">{formatDay(row.original.dueDate)}</span>,
    },
  ];
}

function mobileRowFor(taskPath: string, scope: Scope) {
  return function KpiMobileRow({ row }: DataTableMobileRowProps<KpiRow>) {
    return (
      <MobileRow
        title={row.original.title}
        subtitle={scope === "team" ? row.original.employee : `Due ${formatDay(row.original.dueDate)}`}
        trailing={<KpiStatusBadge status={statusOf(row.original)} />}
        href={`${taskPath}/${row.original.id}`}
      >
        <Meter row={row.original} />
      </MobileRow>
    );
  };
}

/**
 * Tasks measured against a target figure, with the latest figure and
 * whether each is keeping up with the time gone. Yours, or for HR and
 * managers, everyone they can see. One review cycle at a time.
 */
export function KpisView({ selfService = false }: { selfService?: boolean }) {
  const { data: summary } = useApprovalsSummary();
  const [scope, setScope] = useState<Scope>(selfService ? "mine" : "team");
  const [cycleId, setCycleId] = useState<string | null>(null);
  const [show, setShow] = useState<Show>("all");
  const { data, isPending, refetch } = useKpis(scope, cycleId);

  const base = selfService ? "/ess/performance" : "/dashboard/performance";
  const taskPath = `${base}/goals`;
  // Managers in the portal, and everyone in the dashboard, can see others.
  const canSeeTeam = !selfService || Boolean(summary?.hasTeam);

  const all = useMemo(() => data?.tasks ?? [], [data]);
  const counts = useMemo(() => {
    const by = { all: all.length, achieved: 0, on_track: 0, at_risk: 0, off_track: 0 };
    for (const row of all) by[statusOf(row)] += 1;
    return by;
  }, [all]);
  const rows = useMemo(() => (show === "all" ? all : all.filter((row) => statusOf(row) === show)), [all, show]);

  const tableColumns = useMemo(() => columns(taskPath, scope), [taskPath, scope]);
  const MobileKpiRow = useMemo(() => mobileRowFor(taskPath, scope), [taskPath, scope]);
  const selectedCycle = cycleId ?? data?.cycleId ?? null;

  return (
    <>
      <PageHeader title={selfService && scope === "mine" ? "My KPIs" : "KPIs"}>
        <Button asChild>
          <Link href={`${taskPath}/new?measure=target&back=${encodeURIComponent(`${base}/kpis`)}`}>
            <PlusIcon />
            New KPI
          </Link>
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-3">
        {canSeeTeam ? (
          <FilterPills<Scope>
            value={scope}
            onChange={(next) => {
              setScope(next);
              setShow("all");
            }}
            label="Whose KPIs"
            options={
              selfService
                ? [
                    { value: "mine", label: "Mine" },
                    { value: "team", label: "My team" },
                  ]
                : [
                    { value: "team", label: "Everyone I can see" },
                    { value: "mine", label: "Mine" },
                  ]
            }
          />
        ) : null}

        {isPending ? (
          <Skeleton className="h-[260px] rounded-[20px]" />
        ) : !data ? (
          <LoadError message="KPIs didn’t load." onRetry={() => refetch()} />
        ) : !data.cycleId ? (
          <EmptyNote>There’s no review cycle yet. KPIs belong to a cycle, so they show once one starts.</EmptyNote>
        ) : (
          <DataTable
            columns={tableColumns}
            data={rows}
            preserveOrder
            filterPlaceholder={scope === "team" ? "Search by name or KPI" : "Search KPIs"}
            mobileRow={MobileKpiRow}
            toolbarLeft={
              <FilterPills<Show>
                value={show}
                onChange={setShow}
                label="Status"
                options={[
                  { value: "all", label: "All", count: counts.all },
                  ...(["on_track", "at_risk", "off_track", "achieved"] as const).map((status) => ({
                    value: status,
                    label: KPI_STATUS_LABELS[status],
                    count: counts[status],
                  })),
                ]}
              />
            }
            toolbarRight={
              data.cycles.length ? (
                <Select value={selectedCycle ?? undefined} onValueChange={setCycleId}>
                  <SelectTrigger aria-label="Review cycle" className="w-full sm:w-52">
                    <SelectValue placeholder="Review cycle" />
                  </SelectTrigger>
                  <SelectContent>
                    {data.cycles.map((cycle) => (
                      <SelectItem key={cycle.id} value={cycle.id}>
                        {cycle.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null
            }
          />
        )}
        {data?.cycleId && !all.length ? (
          <p className="text-[13px] text-ink-3">
            A KPI is a task measured against a target figure, such as sales or cost per hire. Choose “A target
            figure” under How it’s measured when you create a task.
          </p>
        ) : null}
      </div>
    </>
  );
}
