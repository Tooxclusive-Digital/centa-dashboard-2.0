"use client";

import Link from "next/link";

import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { CentaAIButton } from "@/shared/ui/centa-ai";
import { Skeleton } from "@/shared/ui/dashboard-card";
import FormError from "@/shared/ui/form-error";
import { FormActions } from "@/shared/ui/form-actions";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { ANNOUNCEMENT_FORM_ID, AnnouncementForm } from "../../form/ui/announcement-form";
import { useCreateAnnouncement } from "../hooks/use-create-announcement";

export function CreateAnnouncementView() {
  const {
    form,
    image,
    setImage,
    error,
    aiError,
    aiSubmitting,
    elementsQuery,
    onSubmit,
    applyAiSuggestion,
    refetchElements,
  } = useCreateAnnouncement();

  return (
    <>
      <BackButton href="/dashboard/announcement" label="Back to announcements" className="mb-0" />
      <PageHeader title="New announcement" description="Staff are notified as soon as you publish." />

      {elementsQuery.isPending ? (
        <Skeleton className="h-[520px] rounded-[20px]" />
      ) : !elementsQuery.data ? (
        <LoadError message="Categories didn’t load." onRetry={() => refetchElements()} />
      ) : (
        <AnnouncementForm
          form={form}
          onSubmit={onSubmit}
          elements={elementsQuery.data}
          image={image}
          setImage={setImage}
          error={error}
          dateHint="Leave blank to use today."
          bodyAction={
            <div className="flex items-center gap-3">
              {aiError ? <FormError message={aiError} /> : null}
              <CentaAIButton
                type="button"
                onClick={applyAiSuggestion}
                isLoading={aiSubmitting}
                label="Write with Centa AI"
              />
            </div>
          }
        />
      )}

      <FormActions>
        <Button
          type="submit"
          form={ANNOUNCEMENT_FORM_ID}
          isLoading={form.formState.isSubmitting}
          disabled={!elementsQuery.data}
        >
          Publish
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/announcement">Cancel</Link>
        </Button>
      </FormActions>
    </>
  );
}
