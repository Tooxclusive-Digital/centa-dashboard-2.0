"use client";

import { useState } from "react";
import { addMonths, startOfMonth, subMonths } from "date-fns";

import { useReport } from "@/features/reports/hooks/use-report";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { ChevronLeftIcon, ChevronRightIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import InterviewCalendar, { type Interview } from "./_components/InterviewCalendar";

export default function InterviewPage() {
  const { data, isPending, refetch } = useReport<Interview[]>(["interviews"], "/api/interviews");
  const [month, setMonth] = useState(() => startOfMonth(new Date()));

  return (
    <>
      <PageHeader title="Interview calendar" description="Every interview scheduled across your jobs.">
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => setMonth((current) => subMonths(current, 1))}
          >
            <ChevronLeftIcon />
          </Button>
          <Button variant="outline" onClick={() => setMonth(startOfMonth(new Date()))}>
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => setMonth((current) => addMonths(current, 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </PageHeader>

      {isPending ? (
        <Skeleton className="h-[640px] rounded-[20px]" />
      ) : !data ? (
        <LoadError message="Interviews didn’t load." onRetry={() => refetch()} />
      ) : (
        <InterviewCalendar month={month} interviews={data} />
      )}
    </>
  );
}
