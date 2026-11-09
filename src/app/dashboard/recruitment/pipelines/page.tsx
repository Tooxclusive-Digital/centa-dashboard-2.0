"use client";

import { useState } from "react";

import CreatePipelineTemplateModal from "@/app/dashboard/recruitment/jobs/_components/CreatePipelineTemplateModal";
import { useReport } from "@/features/reports/hooks/use-report";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { TEMPLATE_GRID } from "../_components/template-card";
import PipelineTemplateList, { type PipelineTemplate } from "./_components/PipelineTemplateList";

export default function PipelinePage() {
  const [creating, setCreating] = useState(false);
  const { data, isPending, refetch } = useReport<PipelineTemplate[]>(
    ["pipelineTemplates"],
    "/api/pipeline/templates",
  );

  return (
    <>
      <PageHeader title="Pipeline templates" description="The stages a candidate moves through.">
        <Button onClick={() => setCreating(true)}>
          <PlusIcon />
          New template
        </Button>
      </PageHeader>
      {isPending ? (
        <div className={TEMPLATE_GRID}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[150px] rounded-[20px]" />
          ))}
        </div>
      ) : !data ? (
        <LoadError message="Pipeline templates didn’t load." onRetry={() => refetch()} />
      ) : (
        <PipelineTemplateList templates={data} />
      )}
      <CreatePipelineTemplateModal open={creating} setOpen={setCreating} />
    </>
  );
}
