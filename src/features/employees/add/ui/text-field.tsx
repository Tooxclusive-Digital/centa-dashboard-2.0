"use client";

import type { ComponentProps } from "react";
import { useFormContext } from "react-hook-form";

import { DateInput } from "@/shared/ui/date-input";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

import type { AddEmployeeValues } from "../schema";

type Name = Exclude<keyof AddEmployeeValues, "sendTasks">;
type Common = { name: Name; label: string; required?: boolean; hint?: string };

export function TextField({
  name,
  label,
  required,
  hint,
  ...input
}: Common & Pick<ComponentProps<typeof Input>, "type" | "placeholder" | "inputMode" | "autoComplete">) {
  const { control } = useFormContext<AddEmployeeValues>();
  return (
    <FormField
      name={name}
      control={control}
      render={({ field }) => (
        <FormItem>
          <FormLabel required={required}>{label}</FormLabel>
          <FormControl>
            <Input {...input} {...field} value={field.value ?? ""} />
          </FormControl>
          {hint ? <FormDescription>{hint}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function DateField({ name, label, required, hint }: Common) {
  const { control } = useFormContext<AddEmployeeValues>();
  return (
    <FormField
      name={name}
      control={control}
      render={({ field }) => (
        <FormItem>
          <FormLabel required={required}>{label}</FormLabel>
          <DateInput value={field.value ?? ""} onChange={field.onChange} />
          {hint ? <FormDescription>{hint}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function ChoiceField({
  name,
  label,
  required,
  hint,
  placeholder,
  options,
}: Common & { placeholder?: string; options: { value: string; label: string }[] }) {
  const { control } = useFormContext<AddEmployeeValues>();
  return (
    <FormField
      name={name}
      control={control}
      render={({ field }) => (
        <FormItem>
          <FormLabel required={required}>{label}</FormLabel>
          <Select value={field.value ?? ""} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hint ? <FormDescription>{hint}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
