"use client";

import { use, useState } from "react";
import Link from "next/link";

import { useReport } from "@/features/reports/hooks/use-report";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { FilterPills } from "@/shared/ui/filter-pills";
import { PencilIcon, PlusIcon } from "@/shared/ui/icons";
import PageHeader from "@/shared/ui/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import type { Job } from "@/types/jobs.type";

import JobListView from "../_components/JobListView";
import JobPipelineBoard from "../_components/JobPipelineBoard";
import JobPreview from "../_components/JobPreview";

type PageProps = { params: Promise<{ id: string }> };

export default function JobPipelinePage({ params }: PageProps) {
  const { id } = use(params);
  const [tab, setTab] = useState("candidates");
  const [viewMode, setViewMode] = useState<"kanban" | "list">("kanban");
  const { data: job } = useReport<Job>(["job-header", id], `/api/jobs/${id}`);

  return (
    <>
      <BackButton href="/dashboard/recruitment/jobs" label="Back to jobs" className="mb-0" />
      <PageHeader title={job?.title ?? "Job"}>
        <Button variant="outline" asChild>
          <Link href={`/dashboard/recruitment/jobs/edit/${id}`}>
            <PencilIcon />
            Edit job
          </Link>
        </Button>
        <Button asChild>
          <Link href={`/dashboard/recruitment/jobs/apply/${id}`}>
            <PlusIcon />
            Add candidate
          </Link>
        </Button>
      </PageHeader>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="candidates">Candidates</TabsTrigger>
            <TabsTrigger value="description">Job details</TabsTrigger>
          </TabsList>
          {tab === "candidates" ? (
            <FilterPills
              label="Candidate view"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: "kanban", label: "Board" },
                { value: "list", label: "List" },
              ]}
            />
          ) : null}
        </div>

        <TabsContent value="description" className="mt-5">
          <JobPreview jobId={id} />
        </TabsContent>
        <TabsContent value="candidates" className="mt-5">
          {viewMode === "kanban" ? <JobPipelineBoard jobId={id} /> : <JobListView jobId={id} />}
        </TabsContent>
      </Tabs>
    </>
  );
}
