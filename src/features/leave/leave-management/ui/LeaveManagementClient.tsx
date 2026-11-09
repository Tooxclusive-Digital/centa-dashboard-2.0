"use client";

import Link from "next/link";

import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { useLeaveManagement } from "../hooks/use-leave-management";
import { LeaveBalanceTable } from "./LeaveBalanceTable";
import { LeaveRequestSheet } from "./LeaveRequestSheet";
import { LeaveRequestsTable } from "./LeaveRequestsTable";
import LeaveSummaryCards from "./LeaveSummaryCards";

export default function LeaveManagementClient() {
  const leave = useLeaveManagement();
  const requests = leave.data?.leaveRequests ?? [];
  const balances = leave.data?.leaveBalances ?? [];

  return (
    <>
      <PageHeader title="Leave management" description="Requests, balances and who’s off.">
        <Button variant="outline" asChild>
          <Link href="/dashboard/leave/calendar">Calendar</Link>
        </Button>
        <LeaveRequestSheet />
      </PageHeader>

      {leave.isPending ? (
        <>
          <div className="grid grid-cols-2 gap-4 sm:gap-5 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-[116px] rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-[360px] rounded-2xl" />
        </>
      ) : !leave.data ? (
        <LoadError message="Leave didn’t load." onRetry={() => leave.refetch()} />
      ) : (
        <>
          <LeaveSummaryCards leaves={requests} />
          <Tabs defaultValue="requests">
            <TabsList>
              <TabsTrigger value="requests">Requests</TabsTrigger>
              <TabsTrigger value="balances">Balances</TabsTrigger>
            </TabsList>
            <TabsContent value="requests" className="mt-0">
              <LeaveRequestsTable data={requests} />
            </TabsContent>
            <TabsContent value="balances" className="mt-0">
              <LeaveBalanceTable data={balances} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </>
  );
}
