"use client";

import { useState } from "react";
import Link from "next/link";
import { Copy } from "lucide-react";

import { useReport } from "@/features/reports/hooks/use-report";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { EyeIcon, PencilIcon, PlusIcon, TrashIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import type { OfferTemplatesResponse } from "@/types/offer.type";

import { TEMPLATE_GRID, TemplateCard, TemplateDeleteDialog } from "@/app/dashboard/recruitment/_components/template-card";
import { OfferTemplatePreviewModal } from "@/app/dashboard/recruitment/offers/_components/OfferTemplatePreviewModal";

const HEADING = "font-display text-lg font-semibold tracking-[-0.01em] text-ink";

export default function OfferLetterTemplates() {
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const { data, isPending, refetch } = useReport<OfferTemplatesResponse>(
    ["offer-letter-templates"],
    "/api/offer-letter/company-templates",
  );
  const clone = useCreateMutation({
    endpoint: "/api/offer-letter/clone-company-template",
    successMessage: "Template copied",
    refetchKey: "offer-letter-templates",
  });

  const company = data?.companyTemplates ?? [];
  const system = data?.systemTemplates ?? [];

  return (
    <>
      <PageHeader title="Offer letter templates">
        <Button asChild>
          <Link href="/dashboard/recruitment/settings/offer-templates/create">
            <PlusIcon />
            New template
          </Link>
        </Button>
      </PageHeader>

      {isPending ? (
        <div className={TEMPLATE_GRID}>
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[150px] rounded-[20px]" />
          ))}
        </div>
      ) : !data ? (
        <LoadError message="Offer templates didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          {company.length ? (
            <section className="flex flex-col gap-4">
              <h2 className={HEADING}>Your templates</h2>
              <div className={TEMPLATE_GRID}>
                {company.map((template) => (
                  <TemplateCard
                    key={template.id}
                    title={template.name}
                    description={template.description}
                    scope="Company"
                    isGlobal={false}
                    onOpen={() => setPreviewHtml(template.content)}
                    actions={[
                      { label: "Preview", icon: EyeIcon, onSelect: () => setPreviewHtml(template.content) },
                      {
                        label: "Edit",
                        icon: PencilIcon,
                        href: `/dashboard/recruitment/settings/offer-templates/${template.id}`,
                      },
                      {
                        label: "Delete",
                        icon: TrashIcon,
                        destructive: true,
                        host: (
                          <TemplateDeleteDialog
                            endpoint={`/api/offer-letter/template/${template.id}`}
                            refetchKey="offer-letter-templates"
                            noun="template"
                          />
                        ),
                      },
                    ]}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {system.length ? (
            <section className="flex flex-col gap-4">
              <h2 className={HEADING}>Ready-made templates</h2>
              <div className={TEMPLATE_GRID}>
                {system.map((template) => (
                  <TemplateCard
                    key={template.id}
                    title={template.name}
                    description={template.description}
                    scope="Global"
                    isGlobal
                    onOpen={() => setPreviewHtml(template.content)}
                    actions={[
                      { label: "Preview", icon: EyeIcon, onSelect: () => setPreviewHtml(template.content) },
                      {
                        label: "Copy to company",
                        icon: Copy,
                        onSelect: () => clone({ templateId: template.id }),
                      },
                    ]}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}

      {previewHtml ? (
        <OfferTemplatePreviewModal open templateHtml={previewHtml} onOpenChange={() => setPreviewHtml(null)} />
      ) : null}
    </>
  );
}
