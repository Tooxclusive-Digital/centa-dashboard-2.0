"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { EmptyNote } from "@/shared/ui/dashboard-card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { EyeIcon, TrashIcon } from "@/shared/ui/icons";

import { TEMPLATE_GRID, TemplateCard, TemplateDeleteDialog } from "@/app/dashboard/recruitment/_components/template-card";

export type ScoreCard = {
  id: string;
  name: string;
  description: string;
  isSystem: boolean;
  createdAt: string;
  criteria: { id: string; name: string; description: string; maxScore: number }[];
};

export default function ScoreCardList({ scoreCards }: { scoreCards: ScoreCard[] }) {
  const [selected, setSelected] = useState<ScoreCard | null>(null);
  const [open, setOpen] = useState(false);
  const clone = useCreateMutation({
    endpoint: "/api/interviews/scorecards-templates/clone",
    successMessage: "Scorecard copied",
    refetchKey: "scoreCards",
  });

  const preview = (card: ScoreCard) => {
    setSelected(card);
    setOpen(true);
  };
  const criteria = selected?.criteria?.filter((item) => item.id) ?? [];

  return (
    <>
      <div className={TEMPLATE_GRID}>
        {scoreCards.map((card) => (
          <TemplateCard
            key={card.id}
            title={card.name}
            description={card.description}
            scope={card.isSystem ? "Global" : "Company"}
            isGlobal={card.isSystem}
            onOpen={() => preview(card)}
            actions={[
              { label: "Preview", icon: EyeIcon, onSelect: () => preview(card) },
              card.isSystem && {
                label: "Copy to company",
                icon: Copy,
                onSelect: () => clone({ templateId: card.id }),
              },
              !card.isSystem && {
                label: "Delete",
                icon: TrashIcon,
                destructive: true,
                host: (
                  <TemplateDeleteDialog
                    endpoint={`/api/interviews/scorecards-templates/${card.id}`}
                    refetchKey="scoreCards"
                    noun="scorecard"
                  />
                ),
              },
            ]}
          />
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
            <DialogDescription>{selected?.description}</DialogDescription>
          </DialogHeader>
          {criteria.length ? (
            <ul className="flex flex-col">
              {criteria.map((item) => (
                <li key={item.id} className="border-t border-line-faint py-3 first:border-t-0">
                  <p className="text-sm font-medium text-ink">{item.name}</p>
                  <p className="mt-0.5 text-[13px] text-ink-3">
                    {item.description} Scored out of {item.maxScore}.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote>No criteria yet.</EmptyNote>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
