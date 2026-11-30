"use client";

import { useForm, UseFormReturn, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form } from "@/shared/ui/form";
import { employeeProfileUpdateSchema } from "@/schema/employee";
import FormError from "@/shared/ui/form-error";
import { useEffect, useState } from "react";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { z } from "zod";
import { isAxiosError } from "@/lib/axios";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import Loading from "@/shared/ui/loading";
import BasicInformation from "./BasicInformation";
import { WorkInformation } from "./WorkInformation";
import { PersonalInformation } from "./PersonalInformation";
import FinancialInformation from "./FinancialInformation";
import DependentsForm from "./DependentsForm";
import { Button } from "@/shared/ui/button";
import { useRouter } from "next/navigation";
import PageHeader from "@/shared/ui/page-header";
import { EmployeeALL } from "@/types/employees.type";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useSalesCentaOptions } from "@/features/integrations/salescenta/api";
import { accessStepUrl } from "@/features/integrations/salescenta/ui/access-step";

// Modified to support both create and edit
type EmployeeModalProps = {
  employee?: EmployeeALL;
};

type EmployeeForm = z.infer<typeof employeeProfileUpdateSchema>;

export type FormType = UseFormReturn<EmployeeForm>;

const toPayFrequency = (value?: string): EmployeeForm["payFrequency"] => {
  const v = (value ?? "").toLowerCase().replace(/[^a-z]/g, "");
  if (v === "biweekly") return "Biweekly";
  if (v === "weekly") return "Weekly";
  return "Monthly";
};

export const EmployeeModal = ({ employee }: EmployeeModalProps) => {
  const [error, setError] = useState("");
  const axiosInstance = useAxiosAuth();
  const [isEditing, setIsEditing] = useState(false);
  const { data: session, status } = useSession();
  const form = useForm<z.infer<typeof employeeProfileUpdateSchema>>({
    resolver: zodResolver(employeeProfileUpdateSchema),
    defaultValues: {
      firstName: employee?.core.firstName ?? "",
      lastName: employee?.core.lastName ?? "",
      email: employee?.core.email ?? "",
      employeeNumber: employee?.core.employeeNumber ?? "",
      departmentId: employee?.core.departmentId ?? "",
      jobRoleId: employee?.core.jobRoleId ?? "",
      payGroupId: employee?.core.payGroupId ?? "",
      locationId: employee?.core.locationId ?? "",
      employmentStartDate: employee?.core.employmentStartDate ?? "", // Default empty string or date format
      employmentEndDate: employee?.core.employmentEndDate ?? "",
      confirmed: employee?.core.confirmed ?? false,
      probationEndDate: employee?.core.probationEndDate ?? "",
      grossSalary: employee?.compensation.grossSalary ?? 0,
      bankName: employee?.finance.bankName ?? "",
      bankAccountNumber: employee?.finance.bankAccountNumber ?? "",
      bankAccountName: employee?.finance.bankAccountName ?? "",
      // Neither has a field on the form, and both used to fail validation unseen.
      currency: employee?.finance.currency || "NGN",
      payFrequency: "Monthly",
      tin: employee?.finance.tin ?? "",
      pensionPin: employee?.finance.pensionPin ?? "",
      nhfNumber: employee?.finance.nhfNumber ?? "",
      // Empty strings, so the inputs are controlled from the start.
      dateOfBirth: "",
      phone: "",
      address: "",
      state: "",
      country: "",
      emergencyName: "",
      emergencyPhone: "",
    },
  });

  const payGroupId = form.watch("payGroupId");

  useEffect(() => {
    if (employee) {
      setIsEditing(true);
    }
  }, [employee]);

  const router = useRouter();

  // Fetch company elements, this part stays the same
  const fetchCompanyElements = async () => {
    try {
      const res = await axiosInstance.get("/api/company/company-elements");
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return [];
      }
    }
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["company-elements"],
    queryFn: fetchCompanyElements,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  // The pay group's schedule decides how often they're paid.
  useEffect(() => {
    const group = (data?.payGroups as { id: string; payFrequency?: string }[] | undefined)?.find(
      (g) => g.id === payGroupId,
    );
    form.setValue("payFrequency", toPayFrequency(group?.payFrequency));
  }, [payGroupId, data, form]);

  // With SalesCenta connected, a hire is asked "Will they use SalesCenta?" next.
  const salescenta = useSalesCentaOptions(!employee);

  const createEmployee = useCreateMutation({
    endpoint: "/api/employees/multi",
    successMessage: "Employee Added",
    refetchKey: "employees onboarding",
    onSuccess: (created) => {
      form.reset();
      const employeeId = (created as { data?: unknown } | undefined)?.data;
      router.push(
        salescenta.data?.connected && typeof employeeId === "string"
          ? accessStepUrl({ employeeIds: [employeeId], from: "hire", next: "/dashboard/employees" })
          : "/dashboard/employees",
      );
    },
  });

  const updateEmployee = useCreateMutation({
    endpoint: `/api/employees/multi/${employee?.core.id}`, // PUT or PATCH request to update
    successMessage: "Employee Updated",
    refetchKey: "employees",
    onSuccess: () => {
      form.reset();
      router.push("/dashboard/employees");
    },
  });

  const onSubmit = async (
    values: z.infer<typeof employeeProfileUpdateSchema>,
  ) => {
    setError(""); // Reset error before submitting
    if (employee) {
      await updateEmployee(values, setError, form.reset); // Update existing employee
    } else {
      await createEmployee(values, setError, form.reset); // Create new employee
    }
  };

  // A field that fails but isn't on screen would otherwise do nothing at all.
  const onInvalid = (errors: FieldErrors<EmployeeForm>) => {
    const names = Object.keys(errors) as (keyof EmployeeForm)[];
    const first = names
      .map((name) => document.querySelector<HTMLElement>(`[name="${name}"]`))
      .find(Boolean);
    if (first) {
      first.scrollIntoView({ behavior: "smooth", block: "center" });
      first.focus({ preventScroll: true });
      setError("Fill in the highlighted fields.");
    } else {
      setError(`Something is missing: ${names.join(", ")}.`);
    }
  };

  // While either the session or employee data is loading, show loading state
  if (status === "loading" || isLoading) return <Loading />;
  if (isError) return <p>Error loading data</p>;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={employee ? "Edit Employee" : "Invite Employees"} />

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6">
          <BasicInformation form={form} isEditing={isEditing} />
          <WorkInformation
            form={form}
            departments={data.departments}
            groups={data.payGroups}
            jobRoles={data.jobRoles}
            locations={data.locations}
            costCenters={data.costCenters}
          />
          <PersonalInformation form={form} />
          <FinancialInformation form={form} />
          <DependentsForm form={form} />
        </form>
        {error ? <FormError message={error} /> : ""}

        <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-3 border-t border-line-soft bg-canvas/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <Button
            onClick={form.handleSubmit(onSubmit, onInvalid)}
            isLoading={form.formState.isSubmitting}
          >
            {employee ? "Update" : "Submit"}
          </Button>
        </div>
      </Form>
    </div>
  );
};
