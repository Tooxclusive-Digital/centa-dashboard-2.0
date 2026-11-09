/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { format, parse } from "date-fns";
import { useForm, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { DateInput } from "@/shared/ui/date-input";
import { FormPage, FormPageFallback } from "@/shared/ui/form-page";
import { useReport } from "@/features/reports/hooks/use-report";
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
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import DepartmentModal from "@/features/company/departments/ui/DepartmentModal";
import JobRoleModal from "@/features/company/job-roles/ui/JobRoleModal";

export const employeeProfile = z.object({
  employeeNumber: z.string().min(1),
  departmentId: z.string().min(1),
  locationId: z.string().min(1, "Choose a location"),
  payGroupId: z.string().min(1),
  jobRoleId: z.string().min(1),
  costCenterId: z.string().min(1).nullable(),
  companyRoleId: z.string().min(1),
  employmentStatus: z.enum([
    "probation",
    "active",
    "on_leave",
    "resigned",
    "terminated",
  ]),
  employmentStartDate: z.string(),
  employmentEndDate: z.string().optional(),
  confirmed: z.coerce.boolean(),
});

type EmployeeModalProps = {
  employee: any;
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

  const [isJobRoleOpen, setIsJobRoleOpen] = useState(false);
  const [isDepartmentOpen, setIsDepartmentOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isPayGroupOpen, setIsPayGroupOpen] = useState(false);

  const form = useForm<z.infer<typeof employeeProfile>>({
    resolver: zodResolver(employeeProfile),
    defaultValues: employee,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, isPending, refetch } = useReport<any>(
    ["company-elements"],
    "/api/company/company-elements",
  );

  const updateEmployee = useUpdateMutation({
    endpoint: `/api/employees/${employeeId}`, // PUT or PATCH request to update
    successMessage: "Employment details updated",
    refetchKey: "employee employees",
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    <FormLabel required>Cost center</FormLabel>
                    <Select
                      onValueChange={(value) => field.onChange(value)}
                      value={field.value || ""}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select cost center" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.costCenters?.map(
                          (
                            group: {
                              id: string;
                              name: string | null;
                            },
                            index: number,
                          ) => (
                            <SelectItem key={index} value={group.id}>
                              {group.name ?? ""}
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
                        <SelectValue placeholder="Select location" />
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
                        {data.roles.map(
                          (role: {
                            id: string;
                            name: string;
                            value: string;
                          }) => (
                            <SelectItem key={role.value} value={role.id}>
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

    </FormPage>
  );
};
