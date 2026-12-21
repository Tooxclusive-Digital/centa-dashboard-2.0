"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { useFormContext } from "react-hook-form";

import { CostCenterModal } from "@/app/dashboard/payroll/settings/cost-centers/_components/CostCenterModal";
import DepartmentModal from "@/features/company/departments/ui/DepartmentModal";
import JobRoleModal from "@/features/company/job-roles/ui/JobRoleModal";
import { LocationModal } from "@/features/company/offices/ui/LocationModal";
import { PayGroupModal } from "@/features/payroll/settings/pay-group/ui/PayGroupModal";
import type { CompanyElements } from "@/types/company-elements";
import { Button } from "@/shared/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/shared/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";

type Option = { id: string; name: string };
type AddNew = ComponentType<{ isOpen: boolean; onClose: () => void }>;

/** The company's lists a person can be put in. None of them has to be chosen. */
const LISTS = {
  departmentId: {
    label: "Department",
    none: "No department",
    options: (data: CompanyElements) => data.departments,
    AddNew: DepartmentModal as AddNew,
  },
  jobRoleId: {
    label: "Job role",
    none: "No job role",
    options: (data: CompanyElements) => data.jobRoles?.map(({ id, title }) => ({ id, name: title })),
    AddNew: JobRoleModal as AddNew,
  },
  locationId: {
    label: "Location",
    none: "No location",
    options: (data: CompanyElements) => data.locations,
    AddNew: LocationModal as AddNew,
  },
  payGroupId: {
    label: "Pay group",
    none: "No pay group",
    options: (data: CompanyElements) => data.payGroups,
    AddNew: PayGroupModal as AddNew,
  },
  costCenterId: {
    label: "Cost center",
    none: "No cost center",
    options: (data: CompanyElements) => data.costCenters,
    AddNew: CostCenterModal as AddNew,
  },
} satisfies Record<
  string,
  { label: string; none: string; options: (data: CompanyElements) => Option[] | undefined; AddNew: AddNew }
>;

export type ListFieldName = keyof typeof LISTS;

/** Radix keeps "" for "nothing chosen", so choosing nothing needs a value of its own. */
const NONE = "none";

/**
 * A choice from one of the company's lists, with "Add new" beside it. What
 * they add is chosen for them. `blank` says what leaving it empty does.
 */
export function ListField({
  name,
  elements,
  blank,
}: {
  name: ListFieldName;
  elements: CompanyElements;
  blank?: string;
}) {
  const { label, none, options: read, AddNew } = LISTS[name];
  const options: Option[] = (read(elements) ?? []).filter((option) => option.name);
  const { control, setValue } = useFormContext<Partial<Record<ListFieldName, string | null>>>();
  const [adding, setAdding] = useState(false);

  // What the list held when "Add new" was opened: the one that joins it is theirs.
  const before = useRef<Set<string> | null>(null);
  const ids = options.map((option) => option.id).join();
  useEffect(() => {
    if (!before.current) return;
    const added = ids.split(",").find((id) => id && !before.current?.has(id));
    if (!added) return;
    before.current = null;
    setValue(name, added, { shouldDirty: true });
  }, [ids, name, setValue]);

  return (
    <>
      <FormField
        name={name}
        control={control}
        render={({ field }) => (
          <FormItem>
            <div className="flex items-center justify-between">
              <FormLabel>{label}</FormLabel>
              <Button
                type="button"
                variant="link"
                className="mb-2 h-5 p-0 text-[13px]"
                aria-label={`Add a new ${label.toLowerCase()}`}
                onClick={() => {
                  before.current = new Set(options.map((option) => option.id));
                  setAdding(true);
                }}
              >
                Add new
              </Button>
            </div>
            <Select
              value={field.value ?? ""}
              onValueChange={(value) => field.onChange(value === NONE ? "" : value)}
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder={blank ?? none} />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value={NONE}>{blank ?? none}</SelectItem>
                {options.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        )}
      />
      {adding ? (
        // The dialog has a form of its own: saving it mustn't save this one too.
        <div className="contents" onSubmit={(event) => event.stopPropagation()}>
          <AddNew isOpen onClose={() => setAdding(false)} />
        </div>
      ) : null}
    </>
  );
}
