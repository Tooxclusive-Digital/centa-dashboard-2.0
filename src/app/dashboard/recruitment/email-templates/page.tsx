"use client";

import { useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { PlusIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { TEMPLATE_GRID } from "../_components/template-card";
import CreateEmailTemplateModal from "./_components/CreateEmailTemplateModal";
import EmailTemplateList, { type EmailTemplate } from "./_components/EmailTemplateList";

export default function EmailTemplateSettings() {
  const [creating, setCreating] = useState(false);
  const { data, isPending, refetch } = useReport<EmailTemplate[]>(["emailTemplates"], "/api/interviews/email-templates");

  return (
    <>
      <PageHeader title="Email templates" description="Reusable messages for interview invitations.">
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
        <LoadError message="Email templates didn’t load." onRetry={() => refetch()} />
      ) : (
        <EmailTemplateList templates={data} />
      )}
      <CreateEmailTemplateModal open={creating} setOpen={setCreating} />
    </>
  );
}
