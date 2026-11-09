"use client";

import { useState } from "react";
import { Command as CommandPrimitive } from "cmdk";

import { cn } from "@/lib/utils";
import { Avatars } from "@/shared/ui/avatars";
import { focusRing } from "@/shared/ui/focus-ring";
import { SearchIcon } from "@/shared/ui/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";

import type { OrgNode } from "../types/org-chart.type";

/** Find anyone in the loaded chart; picking them opens their branch and centres on them. */
export function OrgSearch({ people, onPick }: { people: OrgNode[]; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex h-10 w-full items-center gap-2 rounded-xl border-[1.5px] border-line bg-white px-3 text-left text-sm text-ink-4 hover:border-[#B8C0C9] sm:w-72",
            focusRing,
          )}
        >
          <SearchIcon className="size-4 shrink-0 text-ink-3" />
          Find a person
        </button>
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" className="w-[min(22rem,calc(100vw-2rem))] p-0">
        <CommandPrimitive loop>
          <div className="p-2">
            <div className="flex h-10 items-center gap-2 rounded-xl border-[1.5px] border-line px-3 focus-within:border-primary">
              <SearchIcon className="size-4 shrink-0 text-ink-3" />
              <CommandPrimitive.Input
                autoFocus
                placeholder="Name, title or department"
                className="h-full w-full bg-transparent text-sm text-ink outline-none placeholder:text-ink-4"
              />
            </div>
          </div>
          <CommandPrimitive.List className="max-h-80 overflow-y-auto px-2 pb-2">
            <CommandPrimitive.Empty className="px-2 py-6 text-center text-sm text-ink-3">No one found.</CommandPrimitive.Empty>
            {people.map((node) => (
              <CommandPrimitive.Item
                key={node.id}
                value={`${node.name} ${node.title ?? ""} ${node.departmentName ?? ""} ${node.email ?? ""} ${node.id}`}
                onSelect={() => {
                  onPick(node.id);
                  setOpen(false);
                }}
                className="flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 outline-none data-[selected=true]:bg-[#F2F6F7]"
              >
                <Avatars name={node.name} src={node.avatar ?? undefined} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold capitalize text-ink">{node.name}</span>
                  <span className="block truncate text-[12.5px] text-ink-3">
                    {[node.title, node.departmentName].filter(Boolean).join(" · ") || "No job title"}
                  </span>
                </span>
              </CommandPrimitive.Item>
            ))}
          </CommandPrimitive.List>
        </CommandPrimitive>
      </PopoverContent>
    </Popover>
  );
}
