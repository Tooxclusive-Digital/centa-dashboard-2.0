"use client";

import { useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { TEMPLATE_GRID } from "../_components/template-card";
import CreateScorecardModal from "./_components/CreateScorecardModal";
import ScoreCardList, { type ScoreCard } from "./_components/ScoreCardList";

export default function ScoreCardSettingsPage() {
  const [creating, setCreating] = useState(false);
  const { data, isPending, refetch } = useReport<ScoreCard[]>(["scoreCards"], "/api/interviews/scorecards-templates");

  return (
    <>
      <PageHeader title="Scorecards" description="How interviewers rate candidates.">
        <Button onClick={() => setCreating(true)}>
          <PlusIcon />
          New scorecard
        </Button>
      </PageHeader>
      {isPending ? (
        <div className={TEMPLATE_GRID}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[150px] rounded-[20px]" />
          ))}
        </div>
      ) : !data ? (
        <LoadError message="Scorecards didn’t load." onRetry={() => refetch()} />
      ) : (
        <ScoreCardList scoreCards={data} />
      )}
      <CreateScorecardModal open={creating} setOpen={setCreating} />
    </>
  );
}
