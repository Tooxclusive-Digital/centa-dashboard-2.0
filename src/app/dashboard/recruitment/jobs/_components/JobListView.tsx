"use client";

import { Skeleton } from "@/shared/ui/dashboard-card";
import * as React from "react";
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  SortingState,
  ColumnFiltersState,
  VisibilityState,
  flexRender,
} from "@tanstack/react-table";
import { SortHeader } from "@/shared/ui/sort-header";
import { FilterPills } from "@/shared/ui/filter-pills";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { formatDateHumanReadable } from "@/shared/utils/formatDateHumanReadable";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/shared/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Checkbox } from "@/shared/ui/checkbox";
import { Avatars } from "@/shared/ui/avatars";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import Link from "next/link";
import { TemplateSelectionModal } from "../../offers/_components/TemplateSelectionModal";
import { ScheduleInterviewModal } from "../../interviews/_components/ScheduleInterviewModal";

type ResumeScore = {
  score: number;
  strengths: string[];
  weaknesses: string[];
};

type Application = {
  applicationId: string;
  fullName: string;
  email?: string;
  appSource?: string;
  appliedAt: string;
  resumeScore?: ResumeScore;
  stageName: string;
};

type PipelineStage = {
  stageId: string;
  stageName: string;
  applications: Omit<Application, "stageName">[];
};

export default function JobListView({ jobId }: { jobId: string }) {
  const axiosInstance = useAxiosAuth();
  const [stages, setStages] = React.useState<PipelineStage[]>([]);

  const { data, isLoading } = useQuery<Application[]>({
    queryKey: ["pipeline-table", jobId],
    queryFn: async () => {
      const res = await axiosInstance.get(`/api/applications/list/${jobId}`);
      const rawStages: PipelineStage[] = res.data.data;
      setStages(rawStages);

      return rawStages.flatMap((stage) =>
        stage.applications.map((app) => ({
          ...app,
          stageName: stage.stageName,
        })),
      );
    },
  });

  const [stageFilter, setStageFilter] = React.useState("all");
  const rows = React.useMemo(
    () => (stageFilter === "all" ? (data ?? []) : (data ?? []).filter((app) => app.stageName === stageFilter)),
    [data, stageFilter],
  );
  const [rowSelection, setRowSelection] = React.useState({});
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  // Newest applications first, as in every list.
  const [sorting, setSorting] = React.useState<SortingState>([{ id: "appliedAt", desc: true }]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    [],
  );
  const [showModal, setShowModal] = React.useState(false);
  const [showOfferTemplateModal, setShowOfferTemplateModal] =
    React.useState(false);
  const [selectedApplication, setSelectedApplication] =
    React.useState<Application | null>(null);
  const [selectedStage, setSelectedStage] = React.useState<string | null>(null);

  const movingApplication = useUpdateMutation({
    endpoint: "/api/applications/move-stage",
    successMessage: "Candidate moved",
    refetchKey: "pipeline pipeline-table",
  });

  const columns: ColumnDef<Application>[] = [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "fullName",
      header: ({ column }) => <SortHeader column={column} label="Name" />,
      cell: ({ row }) => {
        return (
          <div className="flex items-center space-x-2">
            {Avatars({
              name: row.original.fullName,
            })}
            <div>
              <Link
                href={`/dashboard/recruitment/candidates/${row.original?.applicationId}`}
                className="font-medium capitalize text-ink no-underline hover:text-primary"
              >
                {row.original.fullName}
              </Link>
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <div className="lowercase">{row.getValue("email")}</div>
      ),
    },
    {
      accessorKey: "stageName",
      header: "Stage",
      cell: ({ row }) => (
        <span className="rounded-full bg-fill px-2.5 py-0.5 text-[12.5px] font-medium text-ink-2">
          {row.getValue("stageName")}
        </span>
      ),
    },
    {
      id: "resumeScore",
      accessorFn: (row) => row.resumeScore?.score ?? 0,
      header: ({ column }) => <SortHeader column={column} label="Resume score" />,
      cell: ({ row }) => {
        const score = row.original.resumeScore?.score ?? 0;
        return <span>{score}%</span>;
      },
    },
    {
      accessorKey: "appliedAt",
      header: "Applied",
      cell: ({ row }) =>
        formatDateHumanReadable(new Date(row.getValue("appliedAt"))),
    },
    {
      id: "moveTo",
      header: "Move to",
      cell: ({ row }) => {
        const currentStage = row.original.stageName;

        return (
          <Select
            value={currentStage}
            onValueChange={(newStageName) => {
              const newStage = stages.find((s) => s.stageName === newStageName);
              if (!newStage) return;

              const toStageId = newStage.stageId;
              const toStageLabel = newStage.stageName.toLowerCase();

              setSelectedApplication(row.original);
              setSelectedStage(toStageId);

              if (toStageLabel.includes("interview")) {
                setShowModal(true);
                return;
              }

              if (toStageLabel.includes("offer")) {
                setShowOfferTemplateModal(true);
                return;
              }

              movingApplication({
                applicationId: row.original.applicationId,
                newStageId: toStageId,
              });
            }}
          >
            <SelectTrigger className="w-[160px]" aria-label="Move to stage">
              <SelectValue placeholder="Select stage" />
            </SelectTrigger>
            <SelectContent>
              {stages.map((stage) => (
                <SelectItem
                  key={stage.stageId}
                  value={stage.stageName}
                >
                  {stage.stageName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      },
    },
  ];

  const table = useReactTable({
    data: rows,
    columns,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
    enableRowSelection: true,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  if (isLoading) return <Skeleton className="h-[420px] rounded-[20px]" />;

  return (
    <div className="w-full">
      {data && data.length === 0 ? (
        <DashboardCard title="No candidates yet">
          <EmptyNote>Applicants for this job will show up here.</EmptyNote>
        </DashboardCard>
      ) : (
        <>
          <FilterPills
            label="Filter by stage"
            value={stageFilter}
            onChange={setStageFilter}
            options={[
              { value: "all", label: "All", count: data?.length ?? 0 },
              ...stages.map((stage) => ({
                value: stage.stageName as string,
                label: stage.stageName as string,
                count: stage.applications.length as number,
              })),
            ]}
          />
          <div className="flex items-center py-4 gap-4">
            <Input
              aria-label="Search candidates"
              placeholder="Search candidates"
              value={
                (table.getColumn("fullName")?.getFilterValue() as string) ?? ""
              }
              onChange={(event) =>
                table.getColumn("fullName")?.setFilterValue(event.target.value)
              }
              className="w-60"
            />
            {table.getSelectedRowModel().rows.length > 0 && (
              <Select
                onValueChange={(newStageName) => {
                  const newStage = stages.find(
                    (s) => s.stageName === newStageName,
                  );
                  if (!newStage) return;

                  const updates = table.getSelectedRowModel().rows.map((row) =>
                    movingApplication({
                      applicationId: row.original.applicationId,
                      newStageId: newStage.stageId,
                    }),
                  );

                  Promise.all(updates);
                }}
              >
                <SelectTrigger className="w-[200px]" aria-label="Move selected">
                  <SelectValue placeholder="Move selected to" />
                </SelectTrigger>
                <SelectContent>
                  {stages.map((stage) => (
                    <SelectItem
                      key={stage.stageId}
                      value={stage.stageName}
                      className="text-sm"
                    >
                      {stage.stageName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="overflow-hidden rounded-2xl border border-line-soft bg-white">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id}>
                    {group.headers.map((header) => (
                      <TableHead key={header.id}>
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.length ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      data-state={row.getIsSelected() && "selected"}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          className="py-3.5"
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="text-center h-24"
                    >
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="flex justify-end items-center space-x-2 py-4">
            <Button
              size="sm"
              variant="outline"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </Button>
          </div>
          {selectedApplication && selectedStage && (
            <ScheduleInterviewModal
              isOpen={showModal}
              onClose={() => setShowModal(false)}
              onSuccess={() => {
                movingApplication({
                  applicationId: selectedApplication.applicationId,
                  newStageId: selectedStage,
                });
                setShowModal(false);
              }}
              applicationId={selectedApplication.applicationId}
              candidateEmail={selectedApplication.email || ""}
              stage={
                (() => {
                  const label = selectedStage
                    ? stages
                        .find((s) => s.stageId === selectedStage)
                        ?.stageName.toLowerCase()
                    : "";
                  if (label?.includes("phone")) return "phone_screen";
                  if (label?.includes("tech")) return "tech";
                  if (label?.includes("onsite")) return "onsite";
                  return "final";
                })() as "phone_screen" | "tech" | "onsite" | "final"
              }
            />
          )}
          {selectedApplication && selectedStage && (
            <TemplateSelectionModal
              isOpen={showOfferTemplateModal}
              onClose={() => setShowOfferTemplateModal(false)}
              applicationId={selectedApplication.applicationId}
              newStageId={selectedStage}
            />
          )}
        </>
      )}
    </div>
  );
}
