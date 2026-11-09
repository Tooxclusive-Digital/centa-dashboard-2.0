"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { format } from "date-fns";
import { DataTable } from "@/shared/ui/data-table";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import OnboardingChecklistModal from "./OnboardingChecklistModal";
import { ChevronsUpDown } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Avatars } from "@/shared/ui/avatars";
import { OnboardingEmployee } from "@/types/onboarding/onboarding.type";

const columns: ColumnDef<OnboardingEmployee>[] = [
  {
    accessorKey: "employeeName",
    header: ({ column }) => (
      <Button
        variant="ghost"
        className="px-0 hover:bg-transparent"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        Employee <ChevronsUpDown className="ml-1 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      return (
        <div className="flex items-center gap-3">
          {Avatars({
            name: row.original.employeeName,
          })}
          <div className="min-w-0">
            <div className="capitalize font-medium truncate">
              {row.original.employeeName}
            </div>
            <div className="text-xs text-muted-foreground truncate">
              {row.original.email}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as OnboardingEmployee["status"];
      const variant =
        status === "completed"
          ? "completed"
          : status === "in_progress"
            ? "ongoing"
            : "pending";
      return <Badge variant={variant}>{status}</Badge>;
    },
  },
  {
    accessorKey: "startedAt",
    header: "Started",
    cell: ({ row }) => {
      const date = row.getValue("startedAt") as string;
      return (
        <span className="whitespace-nowrap text-sm">
          {format(new Date(date), "d MMM yyyy")}
        </span>
      );
    },
  },
  {
    id: "progress",
    header: "Progress",
    cell: ({ row }) => {
      const checklist = row.original.checklist;
      return (
        <OnboardingChecklistModal
          checklist={checklist}
          employeeName={row.original.employeeName}
          employeeId={row.original.employeeId}
        />
      );
    },
  },
];

export default function OnboardingEmployeesTable({
  data,
}: {
  data: OnboardingEmployee[] | undefined;
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredData = data?.filter((item) =>
    statusFilter === "all" ? true : item.status === statusFilter,
  );

  return (
    <div className="space-y-4">
      <>
        <div className="flex justify-end">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <DataTable
          columns={columns}
          data={filteredData ?? []}
          onRowClick={(item) => router.push(`/dashboard/employees/${item.employeeId}`)}
        />
      </>
    </div>
  );
}
