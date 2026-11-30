"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import EmptyState from "@/shared/ui/empty-state";
import { FormActions } from "@/shared/ui/form-actions";
import PageHeader from "@/shared/ui/page-header";

import { useSalesCentaSuggestions } from "../api";
import { AccessStep, accessToast, useAccessBatch } from "./access-step";

const EMPLOYEES = "/dashboard/employees";

/**
 * Straight after the hire form ("Will Ada use SalesCenta?") or a bulk
 * upload ("Who will use SalesCenta?"), when SalesCenta is connected.
 */
export function AccessStepPage() {
  const router = useRouter();
  const batch = useAccessBatch(useSearchParams().get("batch"));
  const suggestions = useSalesCentaSuggestions(
    batch?.employeeIds ?? [],
    Boolean(batch),
  );

  if (batch === undefined) {
    return <Skeleton className="h-[220px] max-w-[840px] rounded-[20px]" />;
  }
  if (batch === null) {
    return (
      <>
        <BackButton
          href={EMPLOYEES}
          label="Back to employees"
          className="mb-0"
        />
        <EmptyState
          title="Nothing to ask about here"
          description="This step only follows adding someone. Give SalesCenta access from a person’s profile instead."
          actionLabel="Go to employees"
          actionHref={EMPLOYEES}
        />
      </>
    );
  }

  const next = batch.next || EMPLOYEES;
  const single = batch.employeeIds.length === 1;
  const firstName = suggestions.data?.people[0]?.name.split(" ")[0];
  const title =
    single && batch.from === "hire"
      ? `Will ${firstName ?? "they"} use SalesCenta?`
      : "Who will use SalesCenta?";
  const added = batch.employeeIds.length;

  return (
    <>
      <PageHeader
        title={title}
        description={
          batch.from === "upload"
            ? `${added} ${added === 1 ? "person" : "people"} added in your upload`
            : undefined
        }
      />
      <AccessStep
        employeeIds={batch.employeeIds}
        renderBody={(body) => (
          <div className="flex max-w-[840px] flex-col">
            <DashboardCard
              title={single ? "SalesCenta access" : "Choose who gets access"}
              description={
                single
                  ? "Suggested from what your company already does. They’ll get an invite by email."
                  : "Ticked from what your company already does. Change any role or store, or untick someone. Anyone left unticked is remembered as not using SalesCenta."
              }
            >
              {body}
            </DashboardCard>
          </div>
        )}
        onDone={(result) => {
          toast.success(accessToast(result));
          router.push(next);
        }}
        renderActions={(actions) => (
          <FormActions>
            {actions?.nothingToAsk ? (
              <Button asChild>
                <Link href={next}>Done</Link>
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  disabled={!actions || actions.disabled}
                  isLoading={actions?.pending}
                  onClick={() => actions?.submit()}
                >
                  {actions?.label ?? "Give access"}
                </Button>
                <Button variant="outline" asChild>
                  <Link href={next}>Not now</Link>
                </Button>
              </>
            )}
            {actions?.problem ? (
              <span className="text-[13px] text-danger-ink">
                {actions.problem}
              </span>
            ) : null}
          </FormActions>
        )}
      />
    </>
  );
}
