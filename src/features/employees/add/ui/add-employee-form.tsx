"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useSalesCentaOptions } from "@/features/integrations/salescenta/api";
import { accessStepUrl } from "@/features/integrations/salescenta/ui/access-step";
import { useReport } from "@/features/reports/hooks/use-report";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { Form, FormField } from "@/shared/ui/form";
import { FormPage, FormPageFallback } from "@/shared/ui/form-page";
import { ChevronDownIcon } from "@/shared/ui/icons";
import { Switch } from "@/shared/ui/switch";
import type { CompanyElements } from "@/types/company-elements";

import { ListField } from "../../core/ui/list-field";
import { addEmployeeSchema, toRequest, type AddEmployeeValues } from "../schema";
import { BankFields } from "./bank-fields";
import { ChoiceField, DateField, TextField } from "./text-field";

const FORM_ID = "add-employee-form";
const STAFF = "/dashboard/employees";
const ONBOARDING = "/dashboard/employees/onboarding";
const TEMPLATES = "/dashboard/org/settings/onboarding-templates";

/** Two columns from a tablet up. */
const GRID = "grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2";

const PERSONAL: (keyof AddEmployeeValues)[] = ["bankName", "bankAccountNumber"];

const roleLabel = (name: string) =>
  name.replace(/_/g, " ").replace(/^./, (first) => first.toUpperCase()).replace(/^Hr\b/, "HR");

/**
 * Adds one person. A name, email and start date are enough; the rest can be
 * added now, later, or by them. With onboarding tasks they also get a
 * checklist to work through. `withTasks` starts with those switched on.
 */
export function AddEmployeeForm({ withTasks = false }: { withTasks?: boolean }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [showPersonal, setShowPersonal] = useState(false);
  const home = withTasks ? ONBOARDING : STAFF;

  const { data, isPending, refetch } = useReport<CompanyElements>(
    ["company-elements"],
    "/api/company/company-elements",
  );
  const templates = data?.templates ?? [];

  const form = useForm<AddEmployeeValues>({
    resolver: zodResolver(addEmployeeSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      employmentStartDate: "",
      sendTasks: withTasks,
      employmentStatus: "active",
    },
  });
  const [sendTasks, status] = useWatch({ control: form.control, name: ["sendTasks", "employmentStatus"] });

  // With SalesCenta connected, "Will they use SalesCenta?" is asked next.
  const salescenta = useSalesCentaOptions();
  const create = useCreateMutation<Record<string, unknown>>({
    endpoint: "/api/employees/multi",
    // Says who, once they're added.
    successMessage: "",
    refetchKey: "employees onboarding onboarding-employees",
  });

  const onSubmit = async (values: AddEmployeeValues) => {
    setError("");
    const created = (await create(toRequest(values), setError)) as { data?: unknown } | undefined;
    if (!created) return;
    toast.success(`${values.firstName} ${values.lastName} added`, {
      description: values.sendTasks
        ? "They’ve been emailed an invite, with their onboarding tasks waiting inside."
        : "They’ve been emailed an invite to sign in.",
    });
    const next = values.sendTasks ? ONBOARDING : STAFF;
    router.push(
      salescenta.data?.connected && typeof created.data === "string"
        ? accessStepUrl({ employeeIds: [created.data], from: "hire", next })
        : next,
    );
  };

  /** A problem in the closed section is opened, so it can be seen. */
  const onInvalid = (errors: FieldErrors<AddEmployeeValues>) => {
    if (PERSONAL.some((name) => errors[name])) setShowPersonal(true);
  };

  if (!data) {
    return (
      <FormPageFallback
        backHref={home}
        backLabel={withTasks ? "Back to onboarding" : "Back to employees"}
        isPending={isPending}
        message="This form didn’t load."
        onRetry={() => refetch()}
      />
    );
  }

  const mainOffice = data.locations?.find((location) => location.isPrimary) ?? (data.locations?.length === 1 ? data.locations[0] : undefined);
  const onlyPayGroup = data.payGroups?.length === 1 ? data.payGroups[0] : undefined;
  const roles = (data.roles ?? []).filter((role) => role.name !== "super_admin");

  return (
    <FormPage
      backHref={home}
      backLabel={withTasks ? "Back to onboarding" : "Back to employees"}
      title="Add employee"
      description="Their name, email and start date are all you need. Everything else can wait."
      formId={FORM_ID}
      submitLabel="Add employee"
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form
          id={FORM_ID}
          noValidate
          onSubmit={form.handleSubmit(onSubmit, onInvalid)}
          className="flex flex-col gap-4 sm:gap-5"
        >
          <DashboardCard title="Who’s joining">
            <div className={GRID}>
              <TextField name="firstName" label="First name" required autoComplete="off" />
              <TextField name="lastName" label="Last name" required autoComplete="off" />
              <TextField name="email" label="Work email" type="email" required autoComplete="off" />
              <DateField name="employmentStartDate" label="Start date" required />
            </div>
          </DashboardCard>

          <DashboardCard
            title="Send onboarding tasks"
            description="They get a checklist to work through, and fill in their own personal and bank details."
            action={
              <FormField
                name="sendTasks"
                control={form.control}
                render={({ field }) => (
                  <Switch
                    aria-label="Send onboarding tasks"
                    checked={field.value}
                    disabled={!templates.length}
                    onCheckedChange={(on) => {
                      field.onChange(on);
                      // The only set there is needs no choosing.
                      if (on && templates.length === 1) form.setValue("onboardingTemplateId", templates[0].id);
                    }}
                  />
                )}
              />
            }
          >
            {!templates.length ? (
              <p className="text-sm text-ink-2">
                You haven’t set up any tasks yet.{" "}
                <Link
                  href={TEMPLATES}
                  className={cn("rounded-sm font-semibold text-primary underline-offset-[3px] hover:underline", focusRing)}
                >
                  Set up onboarding tasks
                </Link>
              </p>
            ) : sendTasks ? (
              <div className={GRID}>
                <ChoiceField
                  name="onboardingTemplateId"
                  label="Which tasks"
                  required
                  placeholder="Select a template"
                  options={templates.map((template) => ({ value: template.id, label: template.name }))}
                  hint="They’re marked Onboarding, and left out of payroll, until their own tasks are done."
                />
                <DateField name="probationEndDate" label="Probation ends" hint="Leave it blank if there’s no probation." />
              </div>
            ) : null}
          </DashboardCard>

          <DashboardCard title="Work" description="Optional">
            <div className={GRID}>
              <ListField name="departmentId" elements={data} />
              <ListField name="jobRoleId" elements={data} />
              <ListField
                name="locationId"
                elements={data}
                blank={mainOffice ? `${mainOffice.name} (main office)` : undefined}
              />
              {/* With tasks to do, their status is Onboarding. */}
              {sendTasks ? null : (
                <ChoiceField
                  name="employmentStatus"
                  label="Employment status"
                  options={[
                    { value: "active", label: "Active" },
                    { value: "probation", label: "Probation" },
                    { value: "on_leave", label: "On leave" },
                  ]}
                />
              )}
              {!sendTasks && status === "probation" ? (
                <DateField name="probationEndDate" label="Probation ends" />
              ) : null}
              <ChoiceField
                name="companyRoleId"
                label="Access in Centa"
                placeholder="Employee"
                options={roles.map((role) => ({ value: role.id, label: roleLabel(role.name) }))}
              />
              <TextField
                name="employeeNumber"
                label="Employee ID"
                placeholder="Next free number"
                hint="Leave it blank and we’ll give them one."
              />
            </div>
          </DashboardCard>

          <DashboardCard title="Pay" description="Optional now. They’ll need a salary before payroll can pay them.">
            <div className={GRID}>
              <TextField name="grossSalary" label="Gross salary (₦ a year)" inputMode="decimal" placeholder="2,400,000" />
              <ListField name="payGroupId" elements={data} blank={onlyPayGroup?.name} />
              <ListField name="costCenterId" elements={data} />
            </div>
          </DashboardCard>

          <OptionalSection
            open={showPersonal}
            onToggle={() => setShowPersonal((open) => !open)}
            title="Personal and bank details"
            description="Optional. They can add these themselves once they sign in."
          >
            <div className={GRID}>
              <DateField name="dateOfBirth" label="Date of birth" />
              <TextField name="phone" label="Phone" type="tel" />
              <ChoiceField
                name="gender"
                label="Gender"
                placeholder="Select"
                options={[
                  { value: "male", label: "Male" },
                  { value: "female", label: "Female" },
                  { value: "other", label: "Other" },
                ]}
              />
              <ChoiceField
                name="maritalStatus"
                label="Marital status"
                placeholder="Select"
                options={[
                  { value: "single", label: "Single" },
                  { value: "married", label: "Married" },
                  { value: "divorced", label: "Divorced" },
                ]}
              />
              <TextField name="address" label="Address" />
              <TextField name="state" label="State" />
              <TextField name="country" label="Country" />
              <TextField name="emergencyName" label="Emergency contact" />
              <TextField name="emergencyPhone" label="Emergency contact phone" type="tel" />
            </div>
            <div className={cn(GRID, "border-t border-line-soft pt-5")}>
              <BankFields />
              <TextField name="tin" label="Tax ID (TIN)" />
              <TextField name="pensionPin" label="Pension PIN" />
              <TextField name="nhfNumber" label="NHF number" />
            </div>
          </OptionalSection>
        </form>
      </Form>
    </FormPage>
  );
}

/** A card that starts closed, for what most people will leave for later. */
function OptionalSection({
  title,
  description,
  open,
  onToggle,
  children,
}: {
  title: string;
  description: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-5 rounded-[20px] border border-line-soft bg-white px-[22px] py-[22px] sm:px-6">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className={cn("flex w-full cursor-pointer items-center justify-between gap-3 rounded-sm text-left", focusRing)}
        >
          <span className="flex flex-col gap-1">
            <span className="text-base font-semibold text-ink">{title}</span>
            <span className="text-[13px] font-normal text-ink-3">{description}</span>
          </span>
          <ChevronDownIcon className={cn("size-5 shrink-0 text-ink-3 transition-transform", open && "rotate-180")} />
        </button>
      </h2>
      {open ? children : null}
    </section>
  );
}
