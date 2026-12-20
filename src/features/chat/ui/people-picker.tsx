"use client";

import { useDeferredValue, useState } from "react";

import { cn } from "@/lib/utils";
import { Checkbox } from "@/shared/ui/checkbox";
import { EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { CloseIcon, SearchIcon } from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import { type ChatPerson, useChatPeople } from "../api";

/** Search colleagues and tick the ones you want. */
export function PeoplePicker({
  selected,
  onChange,
  exclude = [],
  autoFocus,
}: {
  selected: ChatPerson[];
  onChange: (people: ChatPerson[]) => void;
  /** Already in the chat. */
  exclude?: string[];
  autoFocus?: boolean;
}) {
  const [search, setSearch] = useState("");
  const query = useDeferredValue(search.trim());
  const { data, isPending } = useChatPeople(query);
  const people = (data ?? []).filter((p) => !exclude.includes(p.userId));
  const isSelected = (id: string) => selected.some((p) => p.userId === id);
  const toggle = (person: ChatPerson) =>
    onChange(isSelected(person.userId) ? selected.filter((p) => p.userId !== person.userId) : [...selected, person]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-3" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name or email"
          aria-label="Search people"
          className="pl-10"
          autoFocus={autoFocus}
        />
      </div>

      {selected.length ? (
        <ul aria-label="Chosen" className="flex flex-wrap gap-1.5">
          {selected.map((person) => (
            <li key={person.userId}>
              <button
                type="button"
                onClick={() => toggle(person)}
                className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-primary-soft pl-1 pr-2.5 text-[13px] font-medium text-primary hover:bg-primary-soft/70"
                aria-label={`Remove ${person.name}`}
              >
                <PersonAvatar name={person.name} src={person.avatarUrl} size="sm" className="size-6 text-[10px]" />
                {person.firstName}
                <CloseIcon className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="-mx-2 max-h-[320px] min-h-[200px] overflow-y-auto">
        {isPending && !data ? (
          <div className="flex flex-col gap-2 px-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 rounded-xl" />
            ))}
          </div>
        ) : people.length === 0 ? (
          <EmptyNote>{query ? "No one matches that." : "There’s no one else to message yet."}</EmptyNote>
        ) : (
          <ul className="flex flex-col">
            {people.map((person) => {
              const checked = isSelected(person.userId);
              return (
                <li key={person.userId}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl px-2 py-2 hover:bg-fill",
                      checked && "bg-tint",
                    )}
                  >
                    <Checkbox checked={checked} onCheckedChange={() => toggle(person)} aria-label={person.name} />
                    <PersonAvatar name={person.name} src={person.avatarUrl} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{person.name}</span>
                      {person.jobRole ? (
                        <span className="block truncate text-[13px] text-ink-3">{person.jobRole}</span>
                      ) : null}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
