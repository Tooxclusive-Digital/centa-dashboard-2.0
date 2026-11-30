"use client";

import type { CompanyElements } from "@/types/company-elements";
import { useState } from "react";
import { useForm, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { FormPage, FormPageFallback } from "@/shared/ui/form-page";
import { useReport } from "@/features/reports/hooks/use-report";
import { useRouter } from "next/navigation";
import { useSalesCentaOptions } from "@/features/integrations/salescenta/api";
import { accessStepUrl } from "@/features/integrations/salescenta/ui/access-step";
import { Button } from "@/shared/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { LocationModal } from "@/features/company/offices/ui/LocationModal";
import { PayGroupModal } from "@/features/payroll/settings/pay-group/ui/PayGroupModal";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { CostCenterModal } from "@/app/dashboard/payroll/settings/cost-centers/_components/CostCenterModal";
import { DateInput } from "@/shared/ui/date-input";
import DepartmentModal from "@/features/company/departments/ui/DepartmentModal";
import JobRoleModal from "@/features/company/job-roles/ui/JobRoleModal";

export const employeeProfile = z.object({
  employeeNumber: z.string().min(1),
  departmentId: z.string().min(1),
  locationId: z.string(),
  payGroupId: z.string().min(1),
  jobRoleId: z.string().min(1),
  costCenterId: z.string().optional(),
  companyRoleId: z.string().min(1),
  onboardingTemplateId: z.string().min(1),
  offerLetterTemplateId: z.string().optional(),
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
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  grossSalary: z.string().min(1, "Gross salary is required"),
});

export type FormType = UseFormReturn<z.infer<typeof employeeProfile>>;

const LIST = "/dashboard/employees/onboarding";
const FORM_ID = "entity-form";

export const OnboardingInviteForm = () => {
  const router = useRouter();
  const salescenta = useSalesCentaOptions();
  const [error, setError] = useState("");
  const [isJobRoleOpen, setIsJobRoleOpen] = useState(false);
  const [isDepartmentOpen, setIsDepartmentOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isPayGroupOpen, setIsPayGroupOpen] = useState(false);
  const [isCostCenterOpen, setIsCostCenterOpen] = useState(false);

  const form = useForm<z.infer<typeof employeeProfile>>({
    resolver: zodResolver(employeeProfile),
    defaultValues: {},
  });

  const { data, isPending, refetch } = useReport<CompanyElements>(
    ["company-elements"],
    "/api/company/company-elements",
  );

  const createEmployeeId = useCreateMutation({
    endpoint: "/api/employees/generate-id",
    successMessage: "Employee ID generated",
  });

  const createEmployee = useCreateMutation({
    endpoint: "/api/employees",
    successMessage: "Invite sent",
    refetchKey: "onboarding-employees onboarding",
    // With SalesCenta connected, ask "Will they use SalesCenta?" next.
    onSuccess: (created) => {
      const id = (created as { data?: { id?: unknown } } | undefined)?.data?.id;
      router.push(
        salescenta.data?.connected && typeof id === "string"
          ? accessStepUrl({ employeeIds: [id], from: "hire", next: LIST })
          : LIST,
      );
    },
  });

  const onSubmit = async (values: z.infer<typeof employeeProfile>) => {
    await createEmployee(values, setError);
  };

  if (!data) {
    return (
      <FormPageFallback
        backHref={LIST}
        backLabel="Back to onboarding"
        isPending={isPending}
        message="This form didn’t load."
        onRetry={() => refetch()}
      />
    );
  }

  const HandleAddExtra = ({ label }: { label: string }) => {
    return (
      <div className="flex items-center justify-between my-0">
        <FormLabel required className="my-0">
          {label.charAt(0) + label.slice(1).toLowerCase()}
        </FormLabel>
        <Button
          variant={"link"}
          className="m-0 h-6 p-0 text-[13px]"
          type="button"
          onClick={() => {
            if (label === "Job Role") {
              setIsJobRoleOpen(true);
            } else if (label === "Department") {
              setIsDepartmentOpen(true);
            } else if (label === "Pay Group") {
              setIsPayGroupOpen(true);
            } else if (label === "Location") {
              setIsLocationOpen(true);
            } else if (label === "Cost Center") {
              setIsCostCenterOpen(true);
            }
          }}
        >
          Add new
        </Button>
      </div>
    );
  };

  return (
    <FormPage
      backHref={LIST}
      backLabel="Back to onboarding"
      title="Send onboarding invite"
      formId={FORM_ID}
      submitLabel="Send invite"
      isSubmitting={form.formState.isSubmitting}
      error={error}
    >
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          id={FORM_ID}
          className="flex flex-col gap-4 sm:gap-5"
        >
          <DashboardCard title="Template">
          <FormField
            name="onboardingTemplateId"
            control={form.control}
            defaultValue={form.getValues("onboardingTemplateId") || ""} // Ensure default value
            render={({ field }) => (
              <FormItem>
                <FormLabel>Onboarding template</FormLabel>
                <Select
                  onValueChange={(value) => field.onChange(value)}
                  value={field.value}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                  <SelectContent>
                    {data.templates?.map(
                      (
                        role: {
                          id: string;
                          name: string;
                        },
                        index: number,
                      ) => (
                        <SelectItem key={index} value={role.id}>
                          {role.name}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          </DashboardCard>

          <DashboardCard title="Personal">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                name="employeeNumber"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <FormLabel required>Employee ID</FormLabel>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            const data = await createEmployeeId();
                            field.onChange(data.data);
                          } catch (error) {
                            console.error(
                              "Failed to generate employee number:",
                              error,
                            );
                          }
                        }}
                      >
                        Generate
                      </Button>
                    </div>
                    <FormControl>
                      <Input type="text" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="firstName"
                control={form.control}
                render={({ field }) => (
                  <FormItem className="mt-3.5">
                    <FormLabel required>First name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="lastName"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Last name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="email"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Email</FormLabel>
                    <FormControl>
                      <Input type="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>

          <DashboardCard title="Work">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                name="companyRoleId"
                control={form.control}
                defaultValue={form.getValues("companyRoleId") || ""} // Ensure default value
                render={({ field }) => (
                  <FormItem className="mt-2">
                    <FormLabel>Role</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.roles
                          ?.filter((role: { name: string }) => {
                            return (
                              role.name !== "super_admin" &&
                              role.name !== "admin"
                            );
                          })
                          .map(
                            (role: { id: string; name: string }) => (
                              <SelectItem key={role.id} value={role.id}>
                                {role.name
                                  .split("_")
                                  .map(
                                    (word) =>
                                      word.charAt(0).toUpperCase() +
                                      word.slice(1),
                                  )
                                  .join(" ")}
                              </SelectItem>
                            ),
                          )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="departmentId"
                control={form.control}
                defaultValue={form.getValues("departmentId") || ""} // Ensure default value
                render={({ field }) => (
                  <FormItem>
                    <HandleAddExtra label="Department" />
                    <Select
                      onValueChange={(value) => field.onChange(value)}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select department" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.departments?.map(
                          (
                            department: {
                              id: string;
                              name: string;
                            },
                            index: number,
                          ) => (
                            <SelectItem key={index} value={department.id}>
                              {department.name}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="jobRoleId"
                control={form.control}
                defaultValue={form.getValues("jobRoleId") || ""} // Ensure default value
                render={({ field }) => (
                  <FormItem>
                    <HandleAddExtra label="Job Role" />
                    <Select
                      onValueChange={(value) => field.onChange(value)}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select job role" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.jobRoles?.map(
                          (
                            role: {
                              id: string;
                              title: string;
                            },
                            index: number,
                          ) => (
                            <SelectItem key={index} value={role.id}>
                              {role.title}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="costCenterId"
                control={form.control}
                defaultValue={form.getValues("costCenterId") || ""} // Ensure default value
                render={({ field }) => (
                  <FormItem>
                    <HandleAddExtra label="Cost Center" />
                    <Select
                      onValueChange={(value) => field.onChange(value)}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select cost center" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.costCenters?.map(
                          (
                            group: {
                              id: string;
                              name: string;
                            },
                            index: number,
                          ) => (
                            <SelectItem key={index} value={group.id}>
                              {group.name}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="payGroupId"
                control={form.control}
                defaultValue={form.getValues("payGroupId") || ""} // Ensure default value
                render={({ field }) => (
                  <FormItem>
                    <HandleAddExtra label="Pay Group" />
                    <Select
                      onValueChange={(value) => field.onChange(value)}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select pay group" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.payGroups?.map(
                          (
                            group: {
                              id: string;
                              name: string;
                            },
                            index: number,
                          ) => (
                            <SelectItem key={index} value={group.id}>
                              {group.name}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                name="locationId"
                control={form.control}
                defaultValue={form.getValues("locationId") || ""} // Ensure default value
                render={({ field }) => (
                  <FormItem>
                    <HandleAddExtra label="Location" />
                    <Select
                      onValueChange={(value) => field.onChange(value)}
                      value={field.value}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select an option" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.locations?.map(
                          (
                            role: {
                              id: string;
                              name: string;
                            },
                            index: number,
                          ) => (
                            <SelectItem key={index} value={role.id}>
                              {role.name}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* This is the second column */}
              <FormField
                name="employmentStatus"
                control={form.control}
                defaultValue={"onboarding"} // Ensure default value
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Employment status</FormLabel>
                    <FormControl>
                      <Input {...field} value={"Onboarding"} disabled />
                    </FormControl>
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
                    <FormControl>
                      <DateInput
                        {...field}
                        onChange={(date) => field.onChange(date)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>

          <DashboardCard title="Compensation">
            <div>
              <FormField
                name="grossSalary"
                control={form.control}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Gross salary (naira)
                    </FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>
        </form>
      </Form>


            <JobRoleModal
              isOpen={isJobRoleOpen}
              onClose={() => setIsJobRoleOpen(false)}
            />
            <DepartmentModal
              isOpen={isDepartmentOpen}
              onClose={() => setIsDepartmentOpen(false)}
            />

            <PayGroupModal
              isOpen={isPayGroupOpen}
              onClose={() => setIsPayGroupOpen(false)}
            />

            <LocationModal
              isOpen={isLocationOpen}
              onClose={() => setIsLocationOpen(false)}
            />

            <CostCenterModal
              isOpen={isCostCenterOpen}
              onClose={() => setIsCostCenterOpen(false)}
            />

    </FormPage>
  );
};
