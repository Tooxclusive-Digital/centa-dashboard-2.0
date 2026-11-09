"use client";

import { useEffect, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useSession } from "next-auth/react";

import { RankedBars, ReportBarChart } from "@/features/reports/ui/report-charts";
import { useToast } from "@/shared/hooks/use-toast";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { ArrowLeftIcon, PencilIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { RowActions } from "@/shared/ui/row-actions";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

type Row = {
  assessmentId: string;
  name: string;
  department: string | null;
  reviewer: string;
  score: number;
  originalScore: number | null;
  reason: string | null;
  recommendation: string | null;
};

type Calibration = {
  cycleId: string | null;
  cycles: { id: string; name: string }[];
  rows: Row[];
  distribution: { label: string; count: number }[];
  byReviewer: { label: string; value: number; count: number }[];
};

function AdjustDialog({ row, onClose, onSaved }: { row: Row | null; onClose: () => void; onSaved: () => void }) {
  const axios = useAxiosAuth();
  const { toast } = useToast();
  const [score, setScore] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    setScore(row ? String(row.score) : "");
    setReason(row?.reason ?? "");
  }, [row]);

  const value = Number(score);
  const valid = score !== "" && Number.isInteger(value) && value >= 0 && value <= 100;

  const save = useMutation({
    mutationFn: () => axios.patch(`/api/calibration/${row?.assessmentId}`, { score: value, reason: reason.trim() }),
    onSuccess: () => {
      toast({ title: "Score updated", variant: "success" });
      onSaved();
      onClose();
    },
    onError: (error) => toast({ title: extractErrorMessage(error), variant: "destructive" }),
  });

  return (
    <Dialog open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust {row?.name}’s score</DialogTitle>
          <DialogDescription>
            This replaces the score everyone sees. {row?.reviewer || "The reviewer"}’s original
            {row?.originalScore != null ? ` of ${row.originalScore}` : ""} is kept.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="calibrated-score">Score out of 100</Label>
            <Input id="calibrated-score" type="number" min={0} max={100} value={score} onChange={(event) => setScore(event.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="calibration-reason">Why</Label>
            <Textarea id="calibration-reason" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate()} disabled={!valid || !reason.trim() || save.isPending}>
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Finished reviews side by side, so a score means the same across teams. */
export function CalibrationView() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [cycleId, setCycleId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Row | null>(null);

  const { data, isPending, error, refetch } = useQuery<Calibration>({
    queryKey: ["calibration", cycleId ?? "current"],
    enabled: Boolean(session?.backendTokens?.accessToken),
    retry: false,
    queryFn: async () => (await axios.get("/api/calibration", { params: cycleId ? { cycleId } : {} })).data.data,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["calibration"] });

  const undo = useMutation({
    mutationFn: (id: string) => axios.patch(`/api/calibration/${id}`, { score: null }),
    onSuccess: refresh,
    onError: (err) => toast({ title: extractErrorMessage(err), variant: "destructive" }),
  });

  const columns: ColumnDef<Row>[] = [
    {
      accessorKey: "name",
      header: "Person",
      cell: ({ row }) => (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold capitalize text-ink">{row.original.name}</p>
          {row.original.department ? <p className="truncate text-[12.5px] text-ink-3">{row.original.department}</p> : null}
        </div>
      ),
    },
    { accessorKey: "reviewer", header: "Reviewer", cell: ({ row }) => <span className="capitalize">{row.original.reviewer}</span> },
    {
      accessorKey: "score",
      header: "Score",
      cell: ({ row }) => (
        <span className="tabular-nums">
          <span className="font-semibold text-ink">{row.original.score}</span>
          {row.original.originalScore != null ? <span className="ml-1.5 text-[12.5px] text-ink-3">was {row.original.originalScore}</span> : null}
        </span>
      ),
    },
    {
      accessorKey: "recommendation",
      header: "Recommendation",
      cell: ({ row }) => <span className="capitalize">{row.original.recommendation ?? "–"}</span>,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <RowActions
          actions={[
            { label: "Adjust score", icon: PencilIcon, skipRowClick: true, onSelect: () => setEditing(row.original) },
            row.original.originalScore != null && {
              label: "Put back the original",
              icon: ArrowLeftIcon,
              skipRowClick: true,
              onSelect: () => undo.mutate(row.original.assessmentId),
            },
          ]}
        />
      ),
    },
  ];

  const header = (
    <PageHeader title="Calibration" description="Compare finished reviews across teams, and even out the scoring.">
      {data?.cycles.length ? (
        <Select value={data.cycleId ?? undefined} onValueChange={setCycleId}>
          <SelectTrigger aria-label="Cycle" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {data.cycles.map((cycle) => (
              <SelectItem key={cycle.id} value={cycle.id}>
                {cycle.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </PageHeader>
  );

  if (isPending) {
    return (
      <>
        {header}
        <Skeleton className="h-[320px] rounded-[20px]" />
      </>
    );
  }
  if (!data) {
    const refused = isAxiosError(error) && error.response?.status === 403;
    return (
      <>
        {header}
        {refused ? (
          <DashboardCard title="Not available">
            <EmptyNote>Calibration is for HR, and for managers of managers.</EmptyNote>
          </DashboardCard>
        ) : (
          <LoadError message="Calibration didn’t load." onRetry={() => refetch()} />
        )}
      </>
    );
  }

  return (
    <>
      {header}
      {data.rows.length === 0 ? (
        <DashboardCard title="Nothing to compare yet">
          <EmptyNote>Reviews appear here once they’re complete.</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-2">
            <DashboardCard title="Score spread" description={`${data.rows.length} finished reviews`}>
              <ReportBarChart
                name="Number of reviews in each score band"
                rows={data.distribution.map((band) => ({ ...band, title: band.label }))}
                series={[{ key: "count", label: "Reviews", color: "#00809A" }]}
                height={220}
                formatValue={(value) => String(value)}
                formatTick={(value) => String(value)}
              />
            </DashboardCard>
            <DashboardCard title="Average by reviewer" description="Spot anyone scoring far above or below the rest">
              <RankedBars rows={data.byReviewer} formatValue={(value) => String(value)} />
            </DashboardCard>
          </div>
          <DataTable columns={columns} data={data.rows} filterKey="name" filterPlaceholder="Search people" />
        </>
      )}
      <AdjustDialog row={editing} onClose={() => setEditing(null)} onSaved={refresh} />
    </>
  );
}
