"use client";

import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/dashboard-card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import {
  useLearned,
  useSalesCentaOptions,
  useSetPattern,
  type LearnedRow,
} from "../api";
import { roleChoices, roleLabel } from "../roles";

/** Select value for "doesn't use SalesCenta" (Radix needs a non-empty value). */
const NO_ACCESS = "__none__";

const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

/**
 * "What CentaHR has learned": each job role and the SalesCenta role most of
 * its people have, filled in by itself from this company's own staff. Any
 * line can be corrected; "Learn again" drops the correction.
 */
export function LearnedList({
  enabled,
  canManage,
}: {
  enabled: boolean;
  canManage: boolean;
}) {
  const learned = useLearned(enabled);
  const options = useSalesCentaOptions(enabled);
  const setPattern = useSetPattern();
  const roles = options.data?.roles ?? [];
  const { plain, others } = roleChoices(roles);

  if (learned.isPending) return <Skeleton className="h-16 rounded-[12px]" />;
  if (!learned.data?.length) {
    return (
      <p className="text-[13px] text-ink-3">
        Nothing yet. It learns from who you link and give access to.
      </p>
    );
  }

  const label = (row: LearnedRow) =>
    row.roleName
      ? (roleLabel(row.roleName, roles) ?? row.roleName)
      : "No access";

  return (
    <ul className="flex flex-col divide-y divide-line-faint">
      {learned.data.map((row) => {
        const title = row.jobRoleTitle ?? "A job role";
        const facts = [
          row.people ? people(row.people) : null,
          row.setByYou ? "set by you" : null,
        ].filter(Boolean);
        return (
          <li
            key={row.jobRoleId}
            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium text-ink">
                {title}
              </span>
              <span className="text-[13px] text-ink-3">
                {facts.join(" · ")}
                {row.setByYou && canManage ? (
                  <>
                    {" · "}
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0 text-[13px]"
                      disabled={setPattern.isPending}
                      onClick={() =>
                        setPattern.mutate({
                          jobRoleId: row.jobRoleId,
                          roleName: null,
                          clear: true,
                        })
                      }
                    >
                      Learn again
                    </Button>
                  </>
                ) : null}
              </span>
            </div>
            {canManage ? (
              <Select
                value={row.roleName ?? NO_ACCESS}
                disabled={!options.data || setPattern.isPending}
                onValueChange={(value) =>
                  setPattern.mutate({
                    jobRoleId: row.jobRoleId,
                    roleName: value === NO_ACCESS ? null : value,
                  })
                }
              >
                <SelectTrigger
                  className="w-40 shrink-0"
                  aria-label={`SalesCenta role for ${title}`}
                >
                  <SelectValue>{label(row)}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {plain.map((choice) => (
                      <SelectItem key={choice.role} value={choice.role}>
                        {choice.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                  {others.length ? (
                    <>
                      <SelectSeparator />
                      <SelectGroup>
                        <SelectLabel>Something else</SelectLabel>
                        {others.map((role) => (
                          <SelectItem key={role.name} value={role.name}>
                            {role.displayName ?? role.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </>
                  ) : null}
                  <SelectSeparator />
                  <SelectItem value={NO_ACCESS}>No access</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <span className="shrink-0 text-sm font-medium text-ink">
                {label(row)}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
