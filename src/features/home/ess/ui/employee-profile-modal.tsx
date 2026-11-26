"use client";

import { useQuery } from "@tanstack/react-query";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { Dialog, DialogContent, DialogTitle } from "@/shared/ui/dialog";
import { Avatars } from "@/shared/ui/avatars";

type EmployeeCard = {
  first_name?: string;
  last_name?: string;
  avatar?: string | null;
  job_role?: string | null;
  department_name?: string | null;
  location?: string | null;
  employeeManager?: { name?: string } | null;
};

export default function EmployeeProfileModal({
  employeeId,
  open,
  onOpenChange,
}: {
  employeeId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const axios = useAxiosAuth();

  const { data, isLoading } = useQuery<EmployeeCard>({
    queryKey: ["employee-card", employeeId],
    enabled: open && !!employeeId,
    queryFn: async () => {
      const res = await axios.get(`/api/employees/employee-card/${employeeId}`);
      return res.data.data;
    },
  });

  const name = `${data?.first_name ?? ""} ${data?.last_name ?? ""}`.trim();
  const place = [data?.department_name, data?.location].filter(Boolean).join(", ");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-32px)] max-w-sm rounded-[20px] p-6">
        <DialogTitle className="sr-only">{name || "Employee"}</DialogTitle>
        {isLoading ? (
          <Skeleton className="h-56 w-full rounded-xl" />
        ) : data ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <Avatars name={name} src={data.avatar} size="lg" />
            <div className="flex flex-col gap-1">
              <p className="font-display text-xl font-semibold tracking-[-0.01em] text-ink">
                {name}
              </p>
              {data.job_role ? <p className="text-sm text-ink-2">{data.job_role}</p> : null}
              {place ? <p className="text-[13px] text-ink-3">{place}</p> : null}
            </div>
            <div className="mt-1 flex w-full items-center justify-between gap-4 border-t border-line-faint pt-3.5 text-sm">
              <span className="text-ink-3">Reports to</span>
              <span className="min-w-0 truncate font-semibold text-ink">
                {data.employeeManager?.name ?? "–"}
              </span>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
