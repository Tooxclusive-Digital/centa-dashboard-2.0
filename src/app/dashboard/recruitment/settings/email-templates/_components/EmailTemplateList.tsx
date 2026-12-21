"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { EyeIcon, TrashIcon } from "@/shared/ui/icons";

import { TEMPLATE_GRID, TemplateCard, TemplateDeleteDialog } from "@/app/dashboard/recruitment/_components/template-card";

export type EmailTemplate = {
  id: string;
  name: string;
  subject: string;
  body: string;
  isGlobal: boolean;
  createdAt: string;
};

export default function EmailTemplateList({ templates }: { templates: EmailTemplate[] }) {
  const [selected, setSelected] = useState<EmailTemplate | null>(null);
  const [open, setOpen] = useState(false);
  const clone = useCreateMutation({
    endpoint: "/api/interviews/email-templates/clone",
    successMessage: "Email template copied",
    refetchKey: "emailTemplates",
  });

  const preview = (template: EmailTemplate) => {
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
            description={template.subject}
            scope={template.isGlobal ? "Global" : "Company"}
            isGlobal={template.isGlobal}
            onOpen={() => preview(template)}
            actions={[
              { label: "Preview", icon: EyeIcon, onSelect: () => preview(template) },
              template.isGlobal && {
                label: "Copy to company",
                icon: Copy,
                onSelect: () => clone({ templateId: template.id }),
              },
              !template.isGlobal && {
                label: "Delete",
                icon: TrashIcon,
                destructive: true,
                host: (
                  <TemplateDeleteDialog
                    endpoint={`/api/interviews/email-templates/${template.id}`}
                    refetchKey="emailTemplates"
                    noun="email template"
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
            <DialogTitle>{selected?.subject}</DialogTitle>
            <DialogDescription>{selected?.name}</DialogDescription>
          </DialogHeader>
          <div className="whitespace-pre-wrap text-sm text-ink-2">{selected?.body}</div>
        </DialogContent>
      </Dialog>
    </>
  );
}
