"use client";

import { cn } from "@/lib/utils";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import type { CompanyElements } from "@/types/company-elements";

import { NAME_LISTS, type Choices, type NameList, type NewName, type UploadCheck } from "../api";
import type { UploadRow } from "../fields";
import { namesCount, people } from "../format";

const TITLES: Record<NameList, string> = {
  departments: "Departments",
  jobRoles: "Job roles",
  locations: "Locations",
};

const ROW_FIELD = { departments: "department", jobRoles: "jobRole", locations: "location" } as const;

const ADD = "add-as-new";

/** Names match whatever their case or spacing, as the API matches them. */
const tidy = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase();
const same = (typed: string | undefined, name: string) => typed !== undefined && tidy(typed) === tidy(name);

const existingNames = (elements: CompanyElements | undefined): Record<NameList, string[]> => ({
  departments: (elements?.departments ?? []).map(({ name }) => name),
  jobRoles: (elements?.jobRoles ?? []).map(({ title }) => title),
  locations: (elements?.locations ?? []).map(({ name }) => name),
});

/**
 * Departments, job roles and locations in the file that don't exist yet.
 * They're added with the people, unless one was meant to be an existing one.
 */
export function NewNames({
  newNames,
  choices,
  rows,
  elements,
  onChoose,
}: {
  newNames: UploadCheck["newNames"];
  choices: Choices;
  rows: readonly UploadRow[];
  elements: CompanyElements | undefined;
  /** `use` is the existing name to use, or null to add it as new. */
  onChoose: (list: NameList, name: string, use: string | null) => void;
}) {
  const existing = existingNames(elements);
  const lists = NAME_LISTS.map((list) => {
    // Once chosen, a name is no longer new, but it stays here so it can be changed back.
    const chosen: NewName[] = Object.keys(choices[list] ?? {})
      .map((name) => ({ name, rows: rows.filter((row) => same(row[ROW_FIELD[list]], name)).length }))
      .filter((name) => name.rows);
    const fresh = newNames[list].filter(({ name }) => !choices[list]?.[name]);
    return { list, names: [...fresh, ...chosen] };
  }).filter(({ names }) => names.length);
  if (!lists.length) return null;

  const adding = namesCount({
    departments: newNames.departments.length,
    jobRoles: newNames.jobRoles.length,
    locations: newNames.locations.length,
  });

  return (
    <DashboardCard
      title={adding ? `This will create ${adding}` : "Names matched to yours"}
      description="They’re in your file but not in Centa yet. If one is just spelt differently, pick yours instead."
    >
      <div className="flex flex-col gap-5">
        {lists.map(({ list, names }) => (
          <div key={list} className="flex flex-col">
            <h3 className="text-[13px] font-semibold text-ink-2">{TITLES[list]}</h3>
            <ul>
              {names.map(({ name, rows, suggestion }) => {
                const use = choices[list]?.[name];
                return (
                  <li
                    key={name}
                    className="flex flex-col gap-2 border-t border-line-faint py-3 first:border-t-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold text-ink">{name}</span>
                      {suggestion && !use ? (
                        <span className="text-[13px] text-ink-2">
                          Did you mean{" "}
                          <button
                            type="button"
                            onClick={() => onChoose(list, name, suggestion)}
                            className={cn(
                              "cursor-pointer rounded-sm font-semibold text-primary underline-offset-[3px] hover:underline",
                              focusRing,
                            )}
                          >
                            {suggestion}
                          </button>
                          ?
                        </span>
                      ) : rows ? (
                        <span className="text-[13px] text-ink-3">{people(rows)}</span>
                      ) : null}
                    </span>
                    <Select value={use ?? ADD} onValueChange={(value) => onChoose(list, name, value === ADD ? null : value)}>
                      <SelectTrigger className="w-full sm:w-[260px]" aria-label={`What to do with ${name}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ADD}>Create “{name}”</SelectItem>
                        {existing[list].map((option) => (
                          <SelectItem key={option} value={option}>
                            Use {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
}
