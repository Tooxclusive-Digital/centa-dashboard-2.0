"use client";

import type { CompanyElements } from "@/types/company-elements";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { format, parse } from "date-fns";
import { useForm, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DateInput } from "@/shared/ui/date-input";
import { FormPage, FormPageFallback } from "@/shared/ui/form-page";
import { ListField } from "@/features/employees/core/ui/list-field";
import { useReport } from "@/features/reports/hooks/use-report";
import { Form, FormField, FormItem, FormLabel, FormMessage } from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

export const employeeProfile = z.object({
  employeeNumber: z.string().min(1),
  // Not everyone has these yet; blank clears them.
  departmentId: z.string().nullish(),
  locationId: z.string().nullish(),
  payGroupId: z.string().nullish(),
  jobRoleId: z.string().nullish(),
  costCenterId: z.string().nullish(),
  companyRoleId: z.string().min(1),
  employmentStatus: z.enum([
    "probation",
    "active",
    "on_leave",
    "resigned",
    "terminated",
    "onboarding",
  ]),
  employmentStartDate: z.string(),
  employmentEndDate: z.string().optional(),
  confirmed: z.coerce.boolean(),
});

export type EmploymentFormValues = z.infer<typeof employeeProfile>;

type EmployeeModalProps = {
  employee: Partial<EmploymentFormValues>;
  employeeId: string; // Optional employeeId for updates
};

export type FormType = UseFormReturn<z.infer<typeof employeeProfile>>;

const toDateInput = (value?: string) => {
  if (!value) return "";
  const date = parse(value.slice(0, 10), "yyyy-MM-dd", new Date());
  return isNaN(date.getTime()) ? "" : format(date, "yyyy-MM-dd");
};

export const EmploymentDetailsForm = ({
  employee,
  employeeId,
}: EmployeeModalProps) => {
  const router = useRouter();
  const profileHref = `/dashboard/employees/${employeeId}?tab=job`;
  const [error, setError] = useState("");

  const form = useForm<z.infer<typeof employeeProfile>>({
    resolver: zodResolver(employeeProfile),
    defaultValues: employee,
  });

  const { data, isPending, refetch } = useReport<CompanyElements>(
    ["company-elements"],
    "/api/company/company-elements",
  );

  const updateEmployee = useUpdateMutation({
    endpoint: `/api/employees/${employeeId}`, // PUT or PATCH request to update
    successMessage: "Employment details updated",
    refetchKey: "employee employees payroll",
    onSuccess: () => router.push(profileHref),
  });

  const onSubmit = async (values: z.infer<typeof employeeProfile>) => {
    await updateEmployee(values, setError);
  };

  if (!data) {
    return (
      <FormPageFallback
        backHref={profileHref}
        backLabel="Back to employee"
        isPending={isPending}
        message="This form didn’t load."
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <FormPage
      backHref={profileHref}
      backLabel="Back to employee"
      title="Edit employment details"
      formId="employment-form"
      submitLabel="Save changes"
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          id="employment-form"
          className="flex flex-col gap-4 sm:gap-5"
        >
          <DashboardCard title="Placement">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <ListField name="departmentId" elements={data} />
              <ListField name="jobRoleId" elements={data} />
              <ListField name="costCenterId" elements={data} />
              <ListField name="payGroupId" elements={data} />
              <ListField name="locationId" elements={data} />
            </div>
          </DashboardCard>

          <DashboardCard title="Employment">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                name="employmentStatus"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Employment status</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a status" />
                      </SelectTrigger>
                      <SelectContent>
                        {employee.employmentStatus === "onboarding" ? (
                          <SelectItem value="onboarding">Onboarding</SelectItem>
                        ) : null}
                        <SelectItem value="probation">Probation</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="on_leave">On leave</SelectItem>
                        <SelectItem value="resigned">Resigned</SelectItem>
                        <SelectItem value="terminated">Terminated</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="employmentStartDate"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Employment start date</FormLabel>
                    <DateInput
                      value={toDateInput(field.value)}
                      onChange={field.onChange}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="confirmed"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmed</FormLabel>
                    <Select
                      onValueChange={(val) => field.onChange(val === "true")}
                      value={String(field.value)} // ensure it's consistent
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="true">Yes</SelectItem>
                        <SelectItem value="false">No</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="companyRoleId"
                control={form.control}
                defaultValue={form.getValues("companyRoleId") || ""} // Ensure default value
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a role" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.roles?.map(
                          (role: { id: string; name: string }) => (
                            <SelectItem key={role.id} value={role.id}>
                              {role.name
                                .split("_")
                                .join(" ")
                                .replace(/^./, (c) => c.toUpperCase())}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>
        </form>
      </Form>
    </FormPage>
  );
};
