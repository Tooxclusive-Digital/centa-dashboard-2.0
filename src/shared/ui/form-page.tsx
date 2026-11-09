"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import { FormActions } from "@/shared/ui/form-actions";
import FormError from "@/shared/ui/form-error";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

type BackLink = { backHref: string; backLabel: string };

/** Full page for creating or editing a record. Save and Cancel sit in the bar at the bottom. */
export function FormPage({
  backHref,
  backLabel,
  title,
  description,
  formId,
  submitLabel,
  isSubmitting,
  error,
  children,
}: BackLink & {
  title: string;
  description?: string;
  /** The id of the <form>, so the header button can submit it. */
  formId: string;
  submitLabel: string;
  isSubmitting?: boolean;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <>
      <BackButton href={backHref} label={backLabel} className="mb-0" />
      <PageHeader title={title} description={description} />
      <div className="flex max-w-[840px] flex-col gap-4 sm:gap-5">
        {error ? <FormError message={error} /> : null}
        {children}
      </div>
      <FormActions>
        <Button type="submit" form={formId} isLoading={isSubmitting} disabled={isSubmitting}>
          {submitLabel}
        </Button>
        <Button variant="outline" asChild>
          <Link href={backHref}>Cancel</Link>
        </Button>
      </FormActions>
    </>
  );
}

/** Shown on an edit page until its record has loaded, or if it can't be found. */
export function FormPageFallback({
  backHref,
  backLabel,
  isPending,
  message,
  onRetry,
}: BackLink & {
  isPending: boolean;
  message: string;
  onRetry: () => void;
}) {
  return (
    <>
      <BackButton href={backHref} label={backLabel} className="mb-0" />
      {isPending ? (
        <Skeleton className="h-[480px] max-w-[840px] rounded-[20px]" />
      ) : (
        <LoadError message={message} onRetry={onRetry} />
      )}
    </>
  );
}
