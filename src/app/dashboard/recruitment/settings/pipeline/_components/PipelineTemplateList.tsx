"use client";

import { useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import { EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { EyeIcon } from "@/shared/ui/icons";

import { TEMPLATE_GRID, TemplateCard } from "@/app/dashboard/recruitment/_components/template-card";

export interface PipelineTemplate {
  id: string;
  name: string;
  description: string;
  isGlobal: boolean;
  createdAt: string;
  stageCount: number;
}

function PipelineStages({ id }: { id: string }) {
  const { data, isPending } = useReport<{ stages: { id: string; name: string }[] }>(
    ["template-stages", id],
    `/api/pipeline/template/${id}`,
  );
  if (isPending) return <Skeleton className="h-32 rounded-xl" />;
  if (!data?.stages?.length) return <EmptyNote>No stages yet.</EmptyNote>;
  return (
    <ol className="flex flex-col gap-2">
      {data.stages.map((stage, index) => (
        <li key={stage.id} className="flex items-center gap-3 text-sm text-ink">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[12px] font-semibold text-primary">
            {index + 1}
          </span>
          {stage.name}
        </li>
      ))}
    </ol>
  );
}

export default function PipelineTemplateList({ templates }: { templates: PipelineTemplate[] }) {
  const [selected, setSelected] = useState<PipelineTemplate | null>(null);
  const [open, setOpen] = useState(false);
  const preview = (template: PipelineTemplate) => {
    setSelected(template);
    setOpen(true);
  };

  return (
    <>
      <div className={TEMPLATE_GRID}>
        {templates.map((template) => (
          <TemplateCard
            key={template.id}
            title={template.name}
            description={template.description}
            scope={template.isGlobal ? "Global" : "Company"}
            isGlobal={template.isGlobal}
            meta={`${template.stageCount} ${template.stageCount === 1 ? "stage" : "stages"}`}
            onOpen={() => preview(template)}
            actions={[{ label: "Preview", icon: EyeIcon, onSelect: () => preview(template) }]}
          />
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
          </DialogHeader>
          {selected ? (
            <div className="flex flex-col gap-4">
              {selected.description ? <p className="text-sm text-ink-2">{selected.description}</p> : null}
              <PipelineStages id={selected.id} />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
