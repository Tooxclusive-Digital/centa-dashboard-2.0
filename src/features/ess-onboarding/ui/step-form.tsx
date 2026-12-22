"use client";

import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/shared/ui/button";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/shared/ui/form";
import DynamicField from "./dynamic-field";
import { ChecklistItem } from "@/types/onboarding.type";
import { useMemo } from "react";
import { useAccountCheck } from "@/features/employees/hooks/use-account-check";

export default function StepForm({
  item,
  maxStep,
  onPrev,
  onNext,
}: {
  item: ChecklistItem;
  maxStep: number; // this should be the HIGHEST order value or total count (see label below)
  onPrev: () => void;
  onNext: (answers: Record<string, unknown>) => void;
}) {
  // Build Zod schema from the fields (with real "required" enforcement)
  const buildSchema = (fields: ChecklistItem["fields"]) => {
    const shape: Record<string, z.ZodTypeAny> = {};

    fields.forEach((f) => {
      let base: z.ZodTypeAny;

      switch (f.fieldType) {
        case "text":
        case "select":
          base = z.string();
          break;

        case "date":
          base = z
            .string()
            .refine((d) => !isNaN(Date.parse(d)), { message: "Invalid date" });
          break;

        case "file":
          // Accept File, string (URL/key), or an object with url/key
          base = z
            .any()
            .refine(
              (v) =>
                v != null &&
                (typeof v === "string" ||
                  (typeof File !== "undefined" && v instanceof File) ||
                  (typeof v === "object" && ("url" in v || "key" in v))),
              { message: "Required" },
            );
          break;

        default:
          base = z.string();
      }

      if (f.required) {
        // For strings, make sure it's not empty
        if (base instanceof z.ZodString) {
          shape[f.fieldKey] = base.min(1, { message: "Required" });
        } else {
          shape[f.fieldKey] = base;
        }
      } else {
        shape[f.fieldKey] = base.optional();
      }
    });

    return z.object(shape);
  };

  const schema = useMemo(() => buildSchema(item.fields), [item.fields]);
  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {},
    mode: "onChange", // live validity
    reValidateMode: "onChange",
    criteriaMode: "all",
  });

  // Watch bank fields for verification
  const bankName = form.watch("bankName");
  const bankAccountNumber = form.watch("bankAccountNumber");

  const account = useAccountCheck({
    bankName,
    accountNumber: bankAccountNumber,
    onName: (name) =>
      form.setValue("bankAccountName", name, {
        shouldValidate: Boolean(name),
        shouldTouch: true,
        shouldDirty: true,
      }),
  });

  const submit = (values: FormValues) => onNext(values);

  const isFirstStep = item.order <= 0;
  const isLastStep = item.order === maxStep; // assumes maxStep is the HIGHEST `order` value

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(submit)}
        className="space-y-6 max-w-2xl"
      >
        {item.fields.map((f) => {
          const isAccountName = f.fieldKey === "bankAccountName";

          return (
            <FormField
              key={f.id}
              control={form.control}
              name={f.fieldKey as keyof FormValues}
              render={({ field }) => (
                <FormItem>
                  <FormLabel required={f.required}>{f.label}</FormLabel>
                  <FormControl>
                    <DynamicField
                      field={f}
                      value={field.value}
                      onChange={field.onChange}
                      checking={isAccountName && account === "checking"}
                      error={
                        isAccountName && account === "unknown" && !field.value
                          ? "We couldn’t look this account up. Check the number, or type the name yourself."
                          : null
                      }
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          );
        })}

        <div className="flex justify-between pt-4">
          <Button
            type="button"
            variant="secondary"
            disabled={isFirstStep}
            onClick={onPrev}
          >
            Previous
          </Button>

          <Button type="submit" disabled={form.formState.isSubmitting}>
            {isLastStep ? "Finish" : "Next"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
