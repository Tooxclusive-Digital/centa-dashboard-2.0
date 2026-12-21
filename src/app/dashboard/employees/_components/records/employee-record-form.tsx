"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { Form } from "@/shared/ui/form";
import { FormPage } from "@/shared/ui/form-page";

import { DynamicFormFields, type FieldConfig } from "../personal/DynamicFormFields";
import { RECORDS, type RecordKind } from "./record-config";

type Values = Record<string, unknown>;

/** API values to form values: dates as yyyy-MM-dd, everything else as text. */
function toFormValues(fields: FieldConfig[], initial: Values): Values {
  return Object.fromEntries(
    fields.map((field) => {
      const value = initial[field.name];
      if (field.type === "boolean") return [field.name, Boolean(value)];
      if (value === null || value === undefined) return [field.name, ""];
      if (field.type === "date") return [field.name, String(value).slice(0, 10)];
      return [field.name, String(value)];
    }),
  );
}

/**
 * Form values to the request body. Blank optional fields go as null: the API
 * rejects "" for dates and links, and null clears them on edit.
 */
function toPayload(kind: RecordKind, values: Values): Values {
  const body = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key, value === "" ? null : value]),
  );
  if (kind === "compensation") {
    // The API calls the date effectiveDate and wants the salary as a number.
    const { startDate, grossSalary, annualRent, ...rest } = body;
    return {
      ...rest,
      effectiveDate: startDate,
      grossSalary: Number(String(grossSalary ?? "").replace(/,/g, "")),
      annualRent: annualRent ? Number(String(annualRent).replace(/,/g, "")) : 0,
    };
  }
  return body;
}

export function EmployeeRecordForm({
  kind,
  employeeId,
  recordId,
  initial,
  title,
  description,
  backHref,
  backLabel,
  selfService,
}: {
  kind: RecordKind;
  employeeId: string;
  recordId?: string;
  initial: Values;
  title: string;
  description?: string;
  backHref: string;
  backLabel: string;
  /** Someone filling in their own record, rather than HR. */
  selfService: boolean;
}) {
  const router = useRouter();
  const config = RECORDS[kind];
  const [error, setError] = useState<string | null>(null);
  const editing = Boolean(recordId) || !config.update;
  const byHr = selfService ? undefined : config.schemaForHr;
  const fields = byHr ? config.fields.map((field) => ({ ...field, required: false })) : config.fields;

  const form = useForm<Values>({
    resolver: zodResolver(byHr ?? config.schema),
    defaultValues: toFormValues(config.fields, initial),
  });

  const create = useCreateMutation<Values>({
    endpoint: config.create(employeeId),
    successMessage: editing ? "Changes saved" : "Added",
    refetchKey: "employee employees payroll",
  });
  const update = useUpdateMutation<Values>({
    endpoint: recordId && config.update ? config.update(recordId) : config.create(employeeId),
    successMessage: "Changes saved",
    refetchKey: "employee employees payroll",
  });

  const onSubmit = async (values: Values) => {
    setError(null);
    const body = toPayload(kind, values);
    // Lists update by record ID. Singletons upsert through the create route.
    const saved =
      recordId && config.update ? await update(body, setError) : await create(body, setError);
    if (saved) router.push(backHref);
  };

  const formId = `employee-${kind}-form`;

  return (
    <FormPage
      backHref={backHref}
      backLabel={backLabel}
      title={title}
      description={description}
      formId={formId}
      submitLabel={editing ? "Save changes" : "Add"}
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form id={formId} onSubmit={form.handleSubmit(onSubmit)}>
          <DashboardCard title="Details">
            <div>
              <DynamicFormFields control={form.control} fields={fields} />
            </div>
          </DashboardCard>
        </form>
      </Form>
    </FormPage>
  );
}
