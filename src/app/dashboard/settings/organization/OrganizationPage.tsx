"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import { OnboardingSchema } from "@/schema/onboarding.schema";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { FormActions } from "@/shared/ui/form-actions";
import FormError from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import PageHeader from "@/shared/ui/page-header";
import type { Company } from "@/types/company.type";

import { ImageDropzone } from "../_components/image-dropzone";

type Values = z.infer<typeof OnboardingSchema>;
const FORM_ID = "company-form";

function valuesFrom(company: Company): Values {
  return {
    logo_url: company.logo_url || "",
    name: company.name || "",
    country: company.country || "",
    primaryContactName: company.primaryContactName || "",
    primaryContactEmail: company.primaryContactEmail || "",
    primaryContactPhone: company.primaryContactPhone || "",
    regNo: company.regNo || "",
  };
}

export default function OrganizationForm({ company }: { company: Company }) {
  const [error, setError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(OnboardingSchema),
    defaultValues: valuesFrom(company),
    mode: "onChange",
  });

  useEffect(() => {
    form.reset(valuesFrom(company));
  }, [company, form]);

  const updateCompany = useUpdateMutation({
    endpoint: "/api/company",
    successMessage: "Company details saved",
    refetchKey: "company onboarding",
  });

  const logo = form.watch("logo_url");

  return (
    <>
      <PageHeader title="Business" description="Used on payslips, tax forms and company emails." />

      <Form {...form}>
        <form
          id={FORM_ID}
          onSubmit={form.handleSubmit((values) => updateCompany(values, setError))}
          className="flex max-w-[840px] flex-col gap-4 sm:gap-5"
        >
          {error ? <FormError message={error} /> : null}

          <DashboardCard title="Logo" description="Shown on payslips and company emails.">
            <ImageDropzone
              value={logo}
              alt="Company logo"
              onChange={(value) => form.setValue("logo_url", value, { shouldDirty: true })}
            />
          </DashboardCard>

          <DashboardCard title="Company">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company name</FormLabel>
                    <FormControl>
                      <Input {...field} disabled />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="country"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Country</FormLabel>
                    <FormControl>
                      <Input {...field} disabled className="capitalize" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="regNo"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel required>Registration number</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormDescription>Your CAC number. It appears on tax forms and official documents.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>

          <DashboardCard title="Company contact" description="Receives tax forms and important updates.">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="primaryContactName"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel required>Name</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="primaryContactEmail"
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
              <FormField
                control={form.control}
                name="primaryContactPhone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel required>Phone</FormLabel>
                    <FormControl>
                      <Input type="tel" {...field} placeholder="+2348012345678" pattern="^\+?[1-9]\d{1,14}$" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </DashboardCard>
        </form>
      </Form>

      <FormActions>
        <Button type="submit" form={FORM_ID} isLoading={form.formState.isSubmitting}>
          Save changes
        </Button>
        <Button variant="outline" asChild>
          <Link href="/dashboard/settings">Cancel</Link>
        </Button>
      </FormActions>
    </>
  );
}
