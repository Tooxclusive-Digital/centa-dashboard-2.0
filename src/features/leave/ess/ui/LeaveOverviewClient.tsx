"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import EmptyState from "@/shared/ui/empty-state";
import { CalendarIcon, PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";

import LeaveRequestTable from "./LeaveRequestTable";

type BalanceEntry = {
  leaveTypeId: string;
  leaveTypeName: string;
  entitlement: string;
  used: string;
  balance: string;
};

function BalanceTile({ entry }: { entry: BalanceEntry }) {
  const balance = parseFloat(entry.balance) || 0;
  const used = parseFloat(entry.used) || 0;
  const entitlement = parseFloat(entry.entitlement) || 0;
  const percent = entitlement ? Math.min(Math.round((used / entitlement) * 100), 100) : 0;

  return (
    <li className="flex w-[216px] shrink-0 flex-col gap-3 rounded-2xl border border-line-soft bg-white px-5 py-4 sm:w-auto">
      <h2 className="truncate text-sm font-medium text-ink-2">{entry.leaveTypeName}</h2>
      <p className="flex items-baseline gap-1.5">
        <span className="font-display text-[28px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink">
          {balance.toLocaleString()}
        </span>
        <span className="text-sm text-ink-3">{balance === 1 ? "day left" : "days left"}</span>
      </p>
      <div
        role="progressbar"
        aria-label={`${entry.leaveTypeName} used`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="h-1.5 overflow-hidden rounded-full bg-[#EDF0F2]"
      >
        <div className="h-1.5 rounded-full bg-[#1C8792]" style={{ width: `${percent}%` }} />
      </div>
      <p className="text-[13px] tabular-nums text-ink-3">
        {used.toLocaleString()} used of {entitlement.toLocaleString()}
      </p>
    </li>
  );
}

export default function LeaveOverviewClient() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const employeeId = session?.employeeId ?? session?.user?.id;

  const balanceQuery = useQuery<BalanceEntry[]>({
    queryKey: ["leave-balance", employeeId],
    enabled: !!employeeId,
    queryFn: async () => {
      const res = await axios.get(`/api/leave-balance/employee/${employeeId}`);
      return res.data.data;
    },
  });

  const requestsQuery = useQuery({
    queryKey: ["leaveRequests", employeeId],
    enabled: !!employeeId,
    queryFn: async () => {
      const res = await axios.get(`/api/leave-request/employee/${employeeId}`);
      return res.data.data;
    },
  });

  const balances = balanceQuery.data;
  const requests = requestsQuery.data;

  return (
    <>
      <PageHeader title="Leave" description="Your leave balances and requests.">
        <Button asChild>
          <Link href="/ess/leave/request">
            <PlusIcon />
            New request
          </Link>
        </Button>
      </PageHeader>

      {balanceQuery.isPending || requestsQuery.isPending ? (
        <>
          <Skeleton className="h-[136px] rounded-2xl" />
          <Skeleton className="h-[320px] rounded-2xl" />
        </>
      ) : !balances || !requests ? (
        <LoadError
          message="Your leave didn’t load."
          onRetry={() => {
            balanceQuery.refetch();
            requestsQuery.refetch();
          }}
        />
      ) : balances.length === 0 ? (
        <SectionCard>
          <EmptyState
            title="No leave balance yet"
            description="Your leave balances will show up here once they’ve been set up."
            icon={<CalendarIcon className="size-14" />}
          />
        </SectionCard>
      ) : (
        <div>
          <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:px-0 xl:grid-cols-4">
            {balances.map((entry) => (
              <BalanceTile key={entry.leaveTypeId} entry={entry} />
            ))}
          </ul>
          <LeaveRequestTable data={requests} />
        </div>
      )}
    </>
  );
}
