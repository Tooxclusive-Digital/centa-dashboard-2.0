"use client";

import * as React from "react";
import { useFormContext } from "react-hook-form";

import { EmployeeCombobox, type EmployeeOption, type EmployeeScope } from "@/shared/ui/employee-combobox";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";

interface EmployeeSelectProps {
  name: string;
  label?: string;
  description?: string;
  placeholder?: string;
  className?: string;
  required?: boolean;
  /** Defaults to whether the user can add employees. */
  allowAddNew?: boolean;
  /** "team" lists only you and the people under you. */
  scope?: EmployeeScope;
  onSelectEmployee?: (employee: EmployeeOption | undefined) => void;
}

/** A form field holding one employee ID. See EmployeeCombobox. */
export const EmployeeSingleSelect: React.FC<EmployeeSelectProps> = ({
  name,
  label,
  description,
  placeholder,
  className,
  required,
  allowAddNew,
  scope,
  onSelectEmployee,
}) => {
  const { control } = useFormContext();

  return (
    <FormField
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <FormItem className={className}>
          {label ? <FormLabel required={required}>{label}</FormLabel> : null}
          <div className="mt-2">
            <FormControl>
              <EmployeeCombobox
                value={field.value as string | undefined}
                onChange={(id) => field.onChange(id)}
                onSelectEmployee={onSelectEmployee}
                placeholder={placeholder}
                allowAddNew={allowAddNew}
                scope={scope}
                aria-invalid={Boolean(fieldState.error)}
              />
            </FormControl>
          </div>
          {description ? <FormDescription>{description}</FormDescription> : null}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};
