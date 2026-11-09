"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { useReport } from "@/features/reports/hooks/use-report";
import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { EmployeeCombobox } from "@/shared/ui/employee-combobox";
import { focusRing } from "@/shared/ui/focus-ring";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from "@/shared/ui/icons";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { SavedNumberInput } from "@/shared/ui/setting-controls";

/** A saved step: a plain approver, or one that only applies above a size. */
export type ChainStep = string | { approver: string; over?: number };

type Row = { key: number; approver: string; over: number };

const ALIASES: Record<string, string> = {
  line_manager: "manager",
  skip_manager: "manager_of_manager",
  hr: "hr_manager",
  ceo: "super_admin",
  finance_manager: "finance_officer",
};
const canonical = (approver: string) => ALIASES[approver] ?? approver;

const LINE_STEPS = [
  { value: "manager", label: "Line manager" },
  { value: "manager_of_manager", label: "Manager’s manager" },
  { value: "department_head", label: "Department head" },
];

const BUILT_IN_ROLES = ["hr_manager", "finance_officer", "payroll_specialist", "admin", "super_admin"];
const NOT_APPROVER_ROLES = new Set(["employee", "manager", "recruiter"]);
const ROLE_NAMES: Record<string, string> = {
  hr_manager: "HR manager",
  finance_officer: "Finance officer",
  payroll_specialist: "Payroll specialist",
  admin: "Admin",
  super_admin: "Super admin",
};
const roleName = (role: string) =>
  ROLE_NAMES[role] ?? role.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

const PERSON = "employee:";

let nextKey = 1;
const toRows = (chain: readonly ChainStep[]): Row[] =>
  chain.map((step) => ({
    key: nextKey++,
    approver: canonical(typeof step === "string" ? step : step.approver),
    over: typeof step === "string" ? 0 : (step.over ?? 0),
  }));

/** A person step with nobody picked yet isn't saved. */
const toSaved = (rows: Row[]): ChainStep[] =>
  rows
    .filter((row) => row.approver !== PERSON)
    .map((row, index) => (row.over > 0 && index > 0 ? { approver: row.approver, over: row.over } : row.approver));

const sameChain = (a: readonly ChainStep[], b: readonly ChainStep[]) => JSON.stringify(a) === JSON.stringify(b);

/**
 * The ordered list of who signs off. `sizeLabel` adds "only over…" to every
 * step after the first ("days" for leave, "amount" for expenses).
 */
export function ApprovalStepsEditor({
  chain,
  onChange,
  sizeUnit,
}: {
  chain: readonly ChainStep[];
  onChange: (next: ChainStep[]) => void;
  sizeUnit?: "days" | "amount";
}) {
  const [rows, setRows] = useState<Row[]>(() => toRows(chain));
  const lastSaved = useRef<readonly ChainStep[]>(chain);

  // Pick up changes from outside (a reload, or a save being undone).
  useEffect(() => {
    if (sameChain(chain, lastSaved.current)) return;
    lastSaved.current = chain;
    setRows(toRows(chain));
  }, [chain]);

  const companyRoles = useReport<{ name: string }[]>(["company-roles"], "/api/permissions/company/roles");
  const roles = useMemo(() => {
    const names = companyRoles.data?.map((role) => role.name) ?? BUILT_IN_ROLES;
    return [...new Set(names)].filter((name) => !NOT_APPROVER_ROLES.has(name));
  }, [companyRoles.data]);

  const commit = (next: Row[]) => {
    setRows(next);
    const saved = toSaved(next);
    if (sameChain(saved, lastSaved.current)) return;
    lastSaved.current = saved;
    onChange(saved);
  };
  const patch = (key: number, change: Partial<Row>) =>
    commit(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  const move = (index: number, by: -1 | 1) => {
    const next = [...rows];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    commit(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const isPerson = row.approver.startsWith(PERSON);
          const known = [...LINE_STEPS.map((s) => s.value), ...roles];
          const selectValue = isPerson ? PERSON : row.approver;
          return (
            <li key={row.key} className="rounded-xl border border-line-soft p-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[12.5px] font-semibold text-primary">
                  {index + 1}
                </span>
                <div className="min-w-[200px] flex-1">
                  <Select
                    value={selectValue}
                    onValueChange={(value) => patch(row.key, { approver: value })}
                  >
                    <SelectTrigger aria-label={`Step ${index + 1} approver`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>From the reporting line</SelectLabel>
                        {LINE_STEPS.map((step) => (
                          <SelectItem key={step.value} value={step.value}>
                            {step.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>Anyone with a role</SelectLabel>
                        {roles.map((role) => (
                          <SelectItem key={role} value={role}>
                            {roleName(role)}
                          </SelectItem>
                        ))}
                        {!isPerson && !known.includes(row.approver) ? (
                          <SelectItem value={row.approver}>{roleName(row.approver)}</SelectItem>
                        ) : null}
                      </SelectGroup>
                      <SelectGroup>
                        <SelectLabel>One person</SelectLabel>
                        <SelectItem value={PERSON}>A specific person</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <IconButton label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                    <ArrowUpIcon />
                  </IconButton>
                  <IconButton label="Move down" disabled={index === rows.length - 1} onClick={() => move(index, 1)}>
                    <ArrowDownIcon />
                  </IconButton>
                  <IconButton
                    label="Remove step"
                    disabled={rows.length === 1}
                    onClick={() => commit(rows.filter((item) => item.key !== row.key))}
                  >
                    <TrashIcon />
                  </IconButton>
                </div>
              </div>

              {isPerson ? (
                <div className="mt-2.5 pl-[34px]">
                  <EmployeeCombobox
                    value={row.approver.slice(PERSON.length) || undefined}
                    onChange={(id) => patch(row.key, { approver: `${PERSON}${id ?? ""}` })}
                    allowAddNew={false}
                    placeholder="Choose who approves"
                  />
                </div>
              ) : null}

              {sizeUnit && index > 0 ? (
                <label className="mt-2.5 flex flex-wrap items-center gap-2 pl-[34px] text-[13px] text-ink-2">
                  Only when over
                  <SavedNumberInput
                    value={row.over}
                    onSave={(value) => patch(row.key, { over: Math.max(0, value) })}
                    className="w-24"
                  />
                  {sizeUnit === "days" ? "days" : "in amount"}
                  <span className="text-ink-3">(0 means always)</span>
                </label>
              ) : null}
            </li>
          );
        })}
      </ol>

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => commit([...rows, { key: nextKey++, approver: "hr_manager", over: 0 }])}
        >
          <PlusIcon />
          Add a step
        </Button>
      </div>
    </div>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-8 items-center justify-center rounded-lg text-ink-2 hover:bg-[#F2F6F7] disabled:cursor-not-allowed disabled:opacity-35 [&_svg]:size-4",
        focusRing,
      )}
    >
      {children}
    </button>
  );
}
