"use client";

import Link from "next/link";

import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { FormActions } from "@/shared/ui/form-actions";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { ANNOUNCEMENT_FORM_ID, AnnouncementForm } from "../../form/ui/announcement-form";
import { useEditAnnouncement } from "../hooks/use-edit-announcement";

export function EditAnnouncementView() {
  const { form, onSubmit, elements, announcement, image, setImage, isPending, retry } =
    useEditAnnouncement();

  return (
    <>
      <BackButton href="/dashboard/announcement" label="Back to announcements" className="mb-0" />
      <PageHeader title="Edit announcement" />

      {isPending ? (
        <Skeleton className="h-[520px] rounded-[20px]" />
      ) : !elements || !announcement ? (
        <LoadError message="This announcement didn’t load." onRetry={retry} />
      ) : (
        <AnnouncementForm
          form={form}
          onSubmit={onSubmit}
          elements={elements}
          image={image}
          setImage={setImage}
          existingImage={announcement.image}
        />
      )}

      <FormActions>
        <Button
          type="submit"
          form={ANNOUNCEMENT_FORM_ID}
          isLoading={form.formState.isSubmitting}
          disabled={!elements || !announcement}
        >
          Save changes
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/announcement">Cancel</Link>
        </Button>
      </FormActions>
    </>
  );
}
