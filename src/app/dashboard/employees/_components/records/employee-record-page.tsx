"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";

import { useReport } from "@/features/reports/hooks/use-report";
import { FormPageFallback } from "@/shared/ui/form-page";

import { EmployeeRecordForm } from "./employee-record-form";
import { RECORDS, employeeBase, type RecordKind } from "./record-config";

type Values = Record<string, unknown>;
type FullResponse = { data: Record<string, unknown> & { core?: { firstName?: string; lastName?: string } } };

type Props = {
  kind: RecordKind;
  /** Omitted in the employee portal: the signed-in employee is used. */
  employeeId?: string;
  recordId?: string;
};

function titleFor(kind: RecordKind, editing: boolean, historyType?: string) {
  if (kind === "history") {
    const what = historyType === "employment" ? "employment" : historyType === "education" ? "education" : "history";
    return editing ? `Edit ${what}` : `Add ${what}`;
  }
  const noun = RECORDS[kind].noun;
  if (!RECORDS[kind].update) return `Edit ${noun}`;
  return editing ? `Edit ${noun}` : `Add a ${noun}`;
}

function RecordPage({ kind, employeeId: givenId, recordId }: Props) {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const selfService = !givenId;
  const employeeId = givenId ?? session?.employeeId ?? session?.user?.id ?? "";
  const config = RECORDS[kind];

  const base = selfService ? "/ess/profile" : employeeBase(employeeId);
  const backHref = `${base}?tab=${config.tab}`;
  const backLabel = selfService ? "Back to my profile" : "Back to employee";

  const { data, isPending, refetch } = useReport<FullResponse>(
    ["employee", employeeId, "record", kind],
    `/api/employees/${employeeId}/full?sections=core,${config.section}`,
  );

  const record = data?.data;
  const sectionValue = record?.[config.section];
  let initial: Values | undefined;
  if (record) {
    if (!config.update) {
      initial = (sectionValue as Values | null) ?? {};
    } else if (recordId) {
      initial = ((sectionValue as Values[] | null) ?? []).find((item) => item.id === recordId);
    } else {
      const type = searchParams.get("type");
      initial = kind === "history" && type ? { type } : {};
    }
  }

  if (!initial) {
    return (
      <FormPageFallback
        backHref={backHref}
        backLabel={backLabel}
        isPending={isPending || !employeeId}
        message={record ? "This record wasn’t found. It may have been removed." : "These details didn’t load."}
        onRetry={() => refetch()}
      />
    );
  }

  const name = [record?.core?.firstName, record?.core?.lastName].filter(Boolean).join(" ");
  const editing = Boolean(recordId) || !config.update;
  const historyType = kind === "history" ? String(initial.type ?? "") : undefined;

  return (
    <EmployeeRecordForm
      key={`${kind}-${recordId ?? "new"}`}
      kind={kind}
      employeeId={employeeId}
      recordId={recordId}
      initial={initial}
      title={titleFor(kind, editing, historyType)}
      description={selfService ? undefined : name || undefined}
      backHref={backHref}
      backLabel={backLabel}
      selfService={selfService}
    />
  );
}

/** Loads the employee record and shows the add or edit form for one part of it. */
export function EmployeeRecordPage(props: Props) {
  return (
    <Suspense fallback={null}>
      <RecordPage {...props} />
    </Suspense>
  );
}
