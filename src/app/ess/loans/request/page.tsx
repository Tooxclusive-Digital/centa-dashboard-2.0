"use client";

import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { FormActions } from "@/shared/ui/form-actions";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { SectionCard } from "@/shared/ui/page-container";
import PageHeader from "@/shared/ui/page-header";
import NavBackButton from "@/features/ess-layout/ui/NavBackButton";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  amount: z.coerce.number().min(1, "Amount must be greater than zero"),
  tenureMonths: z.coerce.number().min(1, "Tenure must be at least 1 month"),
  preferredMonthlyPayment: z.coerce
    .number()
    .min(1, "Preferred monthly payment is required"),
});

type FormData = z.infer<typeof schema>;

export default function SalaryAdvanceRequestPage() {
  const { data: session } = useSession();
  const router = useRouter();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      amount: 0,
      tenureMonths: 0,
      preferredMonthlyPayment: 0,
    },
  });

  const {
    handleSubmit,
    control,
    setError,
    formState: { isSubmitting },
  } = form;

  const requestAdvance = useCreateMutation({
    endpoint: `/api/salary-advance/request/${session?.employeeId ?? session?.user.id}`,
    successMessage: "Salary advance requested successfully",
    refetchKey: "loans",
    onSuccess() {
      router.push("/ess/loans");
    },
  });

  const onSubmit = async (values: FormData) => {
    if (
      values.preferredMonthlyPayment * values.tenureMonths !==
      values.amount
    ) {
      setError("preferredMonthlyPayment", {
        type: "manual",
        message: "Monthly payment × tenure must equal total amount",
      });
      return;
    }

    await requestAdvance(values, (err: string) =>
      setError("name", { type: "manual", message: err }),
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <NavBackButton href="/ess/loans">Back to salary advance</NavBackButton>
      <PageHeader
        title="Request a salary advance"
        description="Apply for a salary advance by filling in the form below."
      />

      <SectionCard className="max-w-[640px]">
      <Form {...form}>
        <form id="loan-request-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. School Fees" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="amount"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Amount</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="5000" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="tenureMonths"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tenure (months)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="e.g. 5" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={control}
            name="preferredMonthlyPayment"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Monthly payment</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="e.g. 1000" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

        </form>
      </Form>

      <p className="mt-4 text-[13px] text-ink-3">
        Monthly payment × tenure must equal the total amount.
      </p>
      </SectionCard>

      <FormActions>
        <Button type="submit" form="loan-request-form" isLoading={isSubmitting}>
          Submit request
        </Button>
        <Button variant="outline" asChild>
          <Link href="/ess/loans">Cancel</Link>
        </Button>
      </FormActions>
    </div>
  );
}
