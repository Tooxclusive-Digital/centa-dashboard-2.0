"use client";

import { useCallback, useId, useMemo, useState } from "react";
import { PiSparkle } from "react-icons/pi";

import { cn } from "@/lib/utils";
import { Checkbox } from "@/shared/ui/checkbox";
import { PersonAvatar } from "@/shared/ui/person-avatar";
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

import type {
  AccessCandidate,
  AccessGrant,
  SalesCentaRole,
  SalesCentaStore,
} from "../api";
import { roleChoices, roleLabel, roleTitle } from "../roles";

type Row = { ticked: boolean; roleName: string | null; storeId: string | null };

/** The store picker's "All stores": every store, and ones added later. */
const ALL_STORES = "__all__";

/**
 * Who gets SalesCenta access, row by row: ticked, role and store filled in
 * from the suggestions. Shared by "Who else will use SalesCenta?", the step
 * after a bulk upload, and the hire form.
 */
export function useAccessRows(
  people: AccessCandidate[],
  stores: SalesCentaStore[],
) {
  // A company with one store isn't asked which.
  const askStore = stores.length > 1;
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(
      people.map((p) => {
        const s = p.suggestion;
        const storeId =
          askStore && s?.allStores
            ? ALL_STORES
            : (s?.storeIds.find((id) =>
                stores.some((store) => store.id === id),
              ) ?? null);
        const ticked = Boolean(p.preTick || s?.preTick);
        return [
          p.employeeId,
          { ticked, roleName: s?.roleName ?? null, storeId },
        ];
      }),
    ),
  );

  const update = useCallback(
    (employeeId: string, patch: Partial<Row>) =>
      setRows((current) => ({
        ...current,
        [employeeId]: { ...current[employeeId], ...patch },
      })),
    [],
  );

  const setAll = useCallback(
    (ticked: boolean) =>
      setRows((current) =>
        Object.fromEntries(
          Object.entries(current).map(([id, row]) => [id, { ...row, ticked }]),
        ),
      ),
    [],
  );

  return useMemo(() => {
    const ticked = people.filter((p) => rows[p.employeeId]?.ticked);
    const incomplete = ticked.filter((p) => {
      const row = rows[p.employeeId];
      return !row.roleName || (askStore && !row.storeId);
    });
    const storeIdsFor = (row: Row) =>
      askStore
        ? row.storeId === ALL_STORES
          ? stores.map((store) => store.id)
          : row.storeId
            ? [row.storeId]
            : []
        : stores.length === 1
          ? [stores[0].id]
          : [];
    const grants: AccessGrant[] = ticked.map((p) => {
      const row = rows[p.employeeId];
      return {
        employeeId: p.employeeId,
        roleName: row.roleName ?? "",
        storeIds: storeIdsFor(row),
        ...(askStore && row.storeId === ALL_STORES ? { allStores: true } : {}),
      };
    });
    const declined = people
      .filter((p) => !rows[p.employeeId]?.ticked)
      .map((p) => p.employeeId);
    return {
      rows,
      update,
      setAll,
      askStore,
      ticked,
      incomplete,
      grants,
      declined,
    };
  }, [people, rows, askStore, stores, update, setAll]);
}

export type AccessRows = ReturnType<typeof useAccessRows>;

export function AccessList({
  people,
  stores,
  roles,
  access,
}: {
  people: AccessCandidate[];
  stores: SalesCentaStore[];
  roles: SalesCentaRole[];
  access: AccessRows;
}) {
  const allId = useId();
  const { plain, others } = roleChoices(roles);
  const tickedCount = access.ticked.length;
  const all = tickedCount === people.length;

  return (
    <div className="flex flex-col">
      {people.length > 1 ? (
        <div className="flex items-center gap-3 border-b border-line-faint pb-3">
          <Checkbox
            id={allId}
            checked={all ? true : tickedCount ? "indeterminate" : false}
            onCheckedChange={() => access.setAll(!all)}
          />
          <label
            htmlFor={allId}
            className="cursor-pointer text-[13px] font-medium text-ink-2"
          >
            {tickedCount} of {people.length} ticked
          </label>
        </div>
      ) : null}

      <ul
        className={cn(
          "flex flex-col divide-y divide-line-faint",
          people.length < 2 && "-my-3.5",
        )}
      >
        {people.map((person) => {
          const row = access.rows[person.employeeId];
          const checkboxId = `access-${person.employeeId}`;
          const missingRole = row.ticked && !row.roleName;
          const missingStore = row.ticked && access.askStore && !row.storeId;
          const reason = person.suggestion?.reason;
          const details = [person.jobRoleTitle, person.officeName]
            .filter(Boolean)
            .join(" · ");
          return (
            <li
              key={person.employeeId}
              className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Checkbox
                  id={checkboxId}
                  className="mt-[10px]"
                  checked={row.ticked}
                  onCheckedChange={(checked) =>
                    access.update(person.employeeId, {
                      ticked: checked === true,
                    })
                  }
                />
                <label
                  htmlFor={checkboxId}
                  className="flex min-w-0 flex-1 cursor-pointer items-start gap-3"
                >
                  <PersonAvatar name={person.name} size="md" />
                  <span className="flex min-w-0 flex-col">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-semibold text-ink">
                        {person.name}
                      </span>
                      {person.note ? (
                        <span className="shrink-0 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                          {person.note}
                        </span>
                      ) : null}
                    </span>
                    <span className="truncate text-[13px] text-ink-3">
                      {details || "No job role yet"}
                    </span>
                    {reason ? (
                      <span className="mt-0.5 flex items-center gap-1 text-[12px] font-medium text-primary">
                        <PiSparkle aria-hidden="true" className="shrink-0" />
                        <span className="truncate">{reason}</span>
                      </span>
                    ) : null}
                  </span>
                </label>
              </div>

              <div className="flex gap-2 pl-[30px] sm:pl-0">
                <Select
                  value={row.roleName ?? undefined}
                  onValueChange={(roleName) =>
                    access.update(person.employeeId, { roleName, ticked: true })
                  }
                >
                  <SelectTrigger
                    className={cn(
                      "w-full sm:w-44",
                      missingRole && "border-danger-line",
                    )}
                    aria-label={`What ${person.name} will do`}
                    aria-invalid={missingRole || undefined}
                  >
                    {/* Always a label (even empty): with none, Radix copies the
                        chosen option in itself, which clashes with React. */}
                    <SelectValue placeholder="What will they do?">
                      {roleLabel(row.roleName, roles) ?? ""}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {plain.map((choice) => (
                        <SelectItem key={choice.role} value={choice.role}>
                          <span className="flex flex-col">
                            <span>{choice.label}</span>
                            <span className="text-[12px] text-ink-3">
                              {choice.hint}
                            </span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                    {others.length ? (
                      <>
                        {plain.length ? <SelectSeparator /> : null}
                        <SelectGroup>
                          <SelectLabel>Something else</SelectLabel>
                          {others.map((role) => (
                            <SelectItem key={role.name} value={role.name}>
                              {roleTitle(role)}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </>
                    ) : null}
                  </SelectContent>
                </Select>

                {access.askStore ? (
                  <Select
                    value={row.storeId ?? undefined}
                    onValueChange={(storeId) =>
                      access.update(person.employeeId, {
                        storeId,
                        ticked: true,
                      })
                    }
                  >
                    <SelectTrigger
                      className={cn(
                        "w-full sm:w-44",
                        missingStore && "border-danger-line",
                      )}
                      aria-label={`${person.name}’s store`}
                      aria-invalid={missingStore || undefined}
                    >
                      <SelectValue placeholder="Which store?">
                        {row.storeId === ALL_STORES
                          ? "All stores"
                          : (stores.find((s) => s.id === row.storeId)?.name ??
                            "")}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ALL_STORES}>
                        <span className="flex flex-col">
                          <span>All stores</span>
                          <span className="text-[12px] text-ink-3">
                            Including stores added later
                          </span>
                        </span>
                      </SelectItem>
                      <SelectSeparator />
                      {stores.map((store) => (
                        <SelectItem key={store.id} value={store.id}>
                          {store.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
