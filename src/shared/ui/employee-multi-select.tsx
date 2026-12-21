"use client";

import * as React from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { cn } from "@/lib/utils";
import {
  EmployeeSearchPanel,
  employeeName,
  useCanAddEmployees,
  useEmployeeOption,
  type EmployeeOption,
} from "@/shared/ui/employee-combobox";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { CloseIcon, PlusIcon } from "@/shared/ui/icons";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

/** Kept for callers that store labels with the IDs (`showName`). */
export type Option = { label: string; value: string };

interface FormMultiSelectProps {
  name: string;
  label?: string;
  description?: string;
  placeholder?: string;
  className?: string;
  /** Store `{ value, label }[]` instead of ID strings. */
  showName?: boolean;
  allowAddNew?: boolean;
}

const toOptions = (value: unknown): Option[] =>
  Array.isArray(value)
    ? value.map((item) =>
        typeof item === "string" ? { value: item, label: "" } : (item as Option),
      )
    : [];

/** A picked person; looks up the name when only the ID is stored. */
function EmployeeChip({
  id,
  label,
  onRemove,
}: {
  id: string;
  label?: string;
  onRemove: () => void;
}) {
  const looked = useEmployeeOption(label ? undefined : id);
  const name = label || (looked ? employeeName(looked) : "…");
  return (
    <span className="inline-flex h-7 items-center gap-1 rounded-full bg-primary-soft pl-2.5 pr-1 text-[13px] font-semibold capitalize text-primary">
      {name}
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
        className={cn("flex size-5 items-center justify-center rounded-full hover:bg-white/70", focusRing)}
      >
        <CloseIcon className="size-3" strokeWidth={2.5} />
      </button>
    </span>
  );
}

/** A form field holding several employees, picked from the same search as EmployeeCombobox. */
export function EmployeeMultiSelect({
  name,
  label,
  description,
  placeholder = "Add people",
  className,
  showName = false,
  allowAddNew,
}: FormMultiSelectProps) {
  const { control } = useFormContext();
  const canAdd = useCanAddEmployees();
  const [open, setOpen] = React.useState(false);
  // Names for chips, filled as people are picked.
  const [names, setNames] = React.useState<Record<string, string>>({});
  const current = toOptions(useWatch({ control, name }));

  return (
    <FormField
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const write = (next: Option[]) =>
          field.onChange(showName ? next : next.map((option) => option.value));
        const toggle = (employee: EmployeeOption) => {
          const label = employeeName(employee);
          setNames((prev) => ({ ...prev, [employee.id]: label }));
          write(
            current.some((option) => option.value === employee.id)
              ? current.filter((option) => option.value !== employee.id)
              : [...current, { value: employee.id, label }],
          );
        };

        return (
          <FormItem className={className}>
            {label ? <FormLabel>{label}</FormLabel> : null}
            <div className="mt-2">
              {/* Hangs from the field, at its width, so it never runs off the screen. */}
              <Popover open={open} onOpenChange={setOpen} modal>
                <FormControl>
                  <PopoverAnchor asChild>
                    <div
                      aria-invalid={Boolean(fieldState.error)}
                      className={cn(
                        "flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-xl border-[1.5px] border-line bg-white px-2 py-1.5",
                        fieldState.error && "border-danger",
                      )}
                    >
                      {current.map((option) => (
                        <EmployeeChip
                          key={option.value}
                          id={option.value}
                          label={names[option.value] || option.label}
                          onRemove={() => write(current.filter((o) => o.value !== option.value))}
                        />
                      ))}

                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className={cn(
                            "inline-flex h-7 items-center gap-1 rounded-full px-2 text-[13px] font-semibold text-ink-3 hover:text-primary",
                            focusRing,
                          )}
                        >
                          <PlusIcon className="size-3.5" strokeWidth={2.5} />
                          {placeholder}
                        </button>
                      </PopoverTrigger>
                    </div>
                  </PopoverAnchor>
                </FormControl>
                <PopoverContent
                  side="bottom"
                  align="start"
                  avoidCollisions={false}
                  className="w-(--radix-popover-trigger-width) p-0"
                >
                  <EmployeeSearchPanel
                    isSelected={(id) => current.some((option) => option.value === id)}
                    onPick={toggle}
                    allowAddNew={allowAddNew ?? canAdd}
                    footerEnd={
                      <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className={cn("rounded-md font-semibold text-ink-2 hover:text-ink", focusRing)}
                      >
                        Done
                      </button>
                    }
                  />
                </PopoverContent>
              </Popover>
            </div>
            {description ? <FormDescription>{description}</FormDescription> : null}
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}
