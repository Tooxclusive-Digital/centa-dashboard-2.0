"use client";

import * as React from "react";
import Link from "next/link";
import { Command as CommandPrimitive } from "cmdk";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Avatars } from "@/shared/ui/avatars";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  BriefcaseIcon,
  CheckIcon,
  ChevronDownIcon,
  MailIcon,
  PlusIcon,
  SearchIcon,
} from "@/shared/ui/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { hasPermission } from "@/shared/utils/has-permission";

/** One row of GET /api/employees/all/summary. Older APIs send only the first four fields. */
export type EmployeeOption = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  employeeNumber?: string | null;
  email?: string | null;
  jobRoleName?: string | null;
  departmentName?: string | null;
  avatarUrl?: string | null;
};

export const employeeName = (employee: EmployeeOption) =>
  `${employee.firstName ?? ""} ${employee.lastName ?? ""}`.trim() || employee.email || "Employee";

/** Everyone seen in any picker this session, so a chosen ID always has a name. */
const known = new Map<string, EmployeeOption>();
const remember = (rows: EmployeeOption[]) => rows.forEach((row) => known.set(row.id, row));

/** For pages that already hold these people, so a preset picker can name them. */
export const rememberEmployees = remember;

function useDebounced<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** "team": only you and the people under you in the reporting line (HR still sees everyone). */
export type EmployeeScope = "all" | "team";

/**
 * Active employees, searched on the server (name, email, number). Refetches
 * when the tab regains focus, so someone added in another tab shows up.
 */
export function useEmployeeSearch(search: string, enabled: boolean, scope: EmployeeScope = "all") {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const q = useDebounced(search.trim());

  return useQuery<EmployeeOption[]>({
    queryKey: ["employees-summary", scope, q],
    enabled: enabled && Boolean(session?.backendTokens?.accessToken),
    queryFn: async () => {
      const res = await axios.get("/api/employees/all/summary", {
        params: { ...(q ? { search: q } : {}), ...(scope === "team" ? { scope } : {}) },
      });
      const rows = (res.data?.data ?? []) as EmployeeOption[];
      remember(rows);
      return rows;
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
    placeholderData: (previous) => previous,
  });
}

/** The picked employee, looked up by ID when no list has shown them yet (e.g. an edit form). */
export function useEmployeeOption(id: string | undefined) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const cached = id ? known.get(id) : undefined;

  const { data } = useQuery<EmployeeOption | null>({
    queryKey: ["employee-option", id],
    enabled: Boolean(id && !cached && session?.backendTokens?.accessToken),
    queryFn: async () => {
      try {
        const res = await axios.get(`/api/employees/${id}`);
        const row = res.data?.data as EmployeeOption | undefined;
        if (!row?.id) return null;
        remember([row]);
        return row;
      } catch {
        return null;
      }
    },
    staleTime: 5 * 60_000,
  });

  return cached ?? data ?? undefined;
}

/** Whether this user may add employees, which decides the "New employee" link. */
export function useCanAddEmployees() {
  const { data: session } = useSession();
  return hasPermission((session?.permissions ?? []) as string[], ["employees.manage"]);
}

export function EmployeeRow({
  employee,
  selected,
}: {
  employee: EmployeeOption;
  selected: boolean;
}) {
  const name = employeeName(employee);
  const role = [employee.jobRoleName, employee.departmentName].filter(Boolean).join(" · ");

  return (
    <>
      <Avatars name={name} src={employee.avatarUrl ?? undefined} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="truncate text-sm font-semibold capitalize text-ink">{name}</span>
          {employee.employeeNumber ? (
            <span className="shrink-0 text-[12px] tabular-nums text-ink-3">{employee.employeeNumber}</span>
          ) : null}
        </span>
        {employee.email || role ? (
          <span className="mt-0.5 flex min-w-0 items-center gap-2 text-[12.5px] text-ink-3">
            {employee.email ? (
              <span className="flex min-w-0 items-center gap-1">
                <MailIcon className="size-3.5 shrink-0" />
                <span className="truncate">{employee.email}</span>
              </span>
            ) : null}
            {employee.email && role ? <span aria-hidden className="h-3 w-px shrink-0 bg-line" /> : null}
            {role ? (
              <span className="flex min-w-0 items-center gap-1">
                <BriefcaseIcon className="size-3.5 shrink-0" />
                <span className="truncate">{role}</span>
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
      <CheckIcon
        aria-hidden
        className={cn("size-4 shrink-0 text-primary", selected ? "opacity-100" : "opacity-0")}
        strokeWidth={2.5}
      />
    </>
  );
}

/**
 * Searchable list in a popover, opening below its trigger. Shared by the
 * single and multi pickers; `isSelected` and `onPick` decide the behaviour.
 */
export function EmployeeSearchPanel({
  isSelected,
  onPick,
  excludeIds,
  allowAddNew,
  footerEnd,
  scope = "all",
}: {
  isSelected: (id: string) => boolean;
  onPick: (employee: EmployeeOption) => void;
  excludeIds?: string[];
  allowAddNew: boolean;
  footerEnd?: React.ReactNode;
  scope?: EmployeeScope;
}) {
  const [search, setSearch] = React.useState("");
  const { data: rows = [], isFetching, isPending } = useEmployeeSearch(search, true, scope);
  const visible = excludeIds?.length ? rows.filter((row) => !excludeIds.includes(row.id)) : rows;

  return (
    // Already searched on the server, so cmdk mustn't filter it again.
    <CommandPrimitive shouldFilter={false} loop className="flex flex-col">
      <div className="p-2">
        <div className="flex h-10 items-center gap-2 rounded-xl border-[1.5px] border-line px-3 focus-within:border-primary">
          <SearchIcon className="size-4 shrink-0 text-ink-3" />
          <CommandPrimitive.Input
            autoFocus
            value={search}
            onValueChange={setSearch}
            placeholder="Search by name, email or number"
            className="h-full w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-4"
          />
          {isFetching && !isPending ? (
            <span aria-hidden className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-line border-t-primary" />
          ) : null}
        </div>
      </div>

      <CommandPrimitive.List className="max-h-[max(8rem,min(20rem,calc(var(--radix-popover-content-available-height)_-_7.5rem)))] overflow-y-auto px-2 pb-2">
        <CommandPrimitive.Empty className="px-2 py-6 text-center text-sm text-ink-3">
          {isPending
            ? "Loading…"
            : search
              ? `No one matches “${search}”.`
              : scope === "team"
                ? "No one reports to you yet."
                : "No employees yet."}
        </CommandPrimitive.Empty>
        {visible.map((employee) => (
          <CommandPrimitive.Item
            key={employee.id}
            value={employee.id}
            onSelect={() => onPick(employee)}
            className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 outline-none data-[selected=true]:bg-[#F2F6F7]"
          >
            <EmployeeRow employee={employee} selected={isSelected(employee.id)} />
          </CommandPrimitive.Item>
        ))}
      </CommandPrimitive.List>

      {allowAddNew || footerEnd ? (
        <div className="flex items-center justify-between gap-3 border-t border-line-soft px-3 py-2.5 text-sm">
          {allowAddNew ? (
            // A new tab keeps a half-filled form here; the list refreshes on return.
            <Link
              href="/dashboard/employees/invite"
              target="_blank"
              rel="noopener"
              className={cn("flex items-center gap-2 rounded-md font-semibold text-primary no-underline hover:underline", focusRing)}
            >
              <span className="flex size-4 items-center justify-center rounded-full bg-primary text-white">
                <PlusIcon className="size-3" strokeWidth={3} />
              </span>
              New employee
            </Link>
          ) : (
            <span />
          )}
          {footerEnd}
        </div>
      ) : null}
    </CommandPrimitive>
  );
}

type ComboboxProps = {
  value: string | null | undefined;
  onChange: (employeeId: string | undefined) => void;
  /** The full row on pick (undefined on clear), to fill other fields without a fetch. */
  onSelectEmployee?: (employee: EmployeeOption | undefined) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Defaults to whether the user can add employees. */
  allowAddNew?: boolean;
  excludeIds?: string[];
  /** "team" lists only you and the people under you. */
  scope?: EmployeeScope;
  /** Replaces the default field-style button. */
  trigger?: React.ReactElement;
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
};

/** Pick one employee. Modelled on the commerce admin's customer picker. */
export function EmployeeCombobox({
  value,
  onChange,
  onSelectEmployee,
  placeholder = "Select an employee",
  disabled,
  allowAddNew,
  excludeIds,
  scope = "all",
  trigger,
  ...aria
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const canAdd = useCanAddEmployees();
  const selected = useEmployeeOption(value || undefined);

  const choose = (employee: EmployeeOption | undefined) => {
    onChange(employee?.id);
    onSelectEmployee?.(employee);
    setOpen(false);
  };

  return (
    // Modal, so its list scrolls and takes focus even inside a dialog.
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild disabled={disabled}>
        {trigger ?? (
          <button
            type="button"
            // PopoverTrigger adds aria-controls (its content's id) at runtime.
            // eslint-disable-next-line jsx-a11y/role-has-required-aria-props
            role="combobox"
            aria-expanded={open}
            aria-haspopup="listbox"
            {...aria}
            className={cn(
              "flex h-11 w-full items-center gap-2.5 rounded-xl border-[1.5px] border-line bg-white px-3 text-left text-[15px] transition-colors hover:border-[#B8C0C9] disabled:cursor-not-allowed disabled:opacity-60",
              aria["aria-invalid"] && "border-danger",
              open && "border-primary",
              focusRing,
            )}
          >
            {value ? (
              <>
                <Avatars
                  name={selected ? employeeName(selected) : "…"}
                  src={selected?.avatarUrl ?? undefined}
                  size="sm"
                  className="!size-6 text-[10px]"
                />
                <span className="min-w-0 truncate font-medium capitalize text-ink">
                  {selected ? employeeName(selected) : "Loading…"}
                </span>
                {selected?.employeeNumber ? (
                  <span className="shrink-0 text-[13px] tabular-nums text-ink-3">{selected.employeeNumber}</span>
                ) : null}
              </>
            ) : (
              <span className="truncate text-ink-4">{placeholder}</span>
            )}
            <ChevronDownIcon className="ml-auto size-4 shrink-0 text-ink-3" />
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent
        side="bottom"
        align="start"
        avoidCollisions={false}
        className="w-(--radix-popover-trigger-width) min-w-80 max-w-[calc(100vw-2rem)] p-0"
      >
        <EmployeeSearchPanel
          isSelected={(id) => id === value}
          onPick={(employee) => choose(employee)}
          excludeIds={excludeIds}
          scope={scope}
          allowAddNew={allowAddNew ?? (scope === "all" && canAdd)}
          footerEnd={
            value ? (
              <button
                type="button"
                onClick={() => choose(undefined)}
                className={cn("rounded-md text-ink-3 hover:text-ink", focusRing)}
              >
                Clear
              </button>
            ) : null
          }
        />
      </PopoverContent>
    </Popover>
  );
}
