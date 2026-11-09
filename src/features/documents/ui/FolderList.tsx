"use client";

import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  LockIcon,
  PencilIcon,
  TrashIcon,
} from "@/shared/ui/icons";
import { Input } from "@/shared/ui/input";
import { RowActions } from "@/shared/ui/row-actions";

import type { FolderItem } from "../types/documents.type";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { FolderDialog } from "./FolderDialog";

type FolderNode = FolderItem & { children?: FolderNode[] };

const matches = (node: FolderNode, query: string): boolean =>
  node.name.toLowerCase().includes(query) ||
  (node.children?.some((child) => matches(child, query)) ?? false);

function FolderRow({
  folder,
  depth,
  query,
  activeFolderId,
  onSelectFolder,
  openKeys,
  onToggle,
}: {
  folder: FolderNode;
  depth: number;
  query: string;
  activeFolderId: string | null;
  onSelectFolder: (id: string) => void;
  openKeys: Record<string, boolean>;
  onToggle: (depth: number, id: string) => void;
}) {
  const isActive = folder.id === activeFolderId;
  const children = (folder.children ?? []).filter((child) => !query || matches(child, query));
  const hasChildren = children.length > 0;
  // While searching, a match inside a closed folder still has to be visible.
  const isOpen = Boolean(query) || Boolean(openKeys[`${depth}:${folder.id}`]);
  const Chevron = isOpen ? ChevronDownIcon : ChevronRightIcon;

  return (
    <li>
      <div
        className={cn(
          "flex items-center gap-1 rounded-xl pr-1 transition-colors",
          isActive ? "bg-primary-soft" : "hover:bg-[#F8FAFB]",
        )}
        style={{ paddingLeft: 4 + depth * 16 }}
      >
        {hasChildren ? (
          <button
            type="button"
            aria-label={isOpen ? `Collapse ${folder.name}` : `Expand ${folder.name}`}
            onClick={() => onToggle(depth, folder.id)}
            className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg text-ink-3", focusRing)}
          >
            <Chevron className="size-4" strokeWidth={2} />
          </button>
        ) : (
          <span className="size-7 shrink-0" />
        )}

        <button
          type="button"
          aria-current={isActive ? "true" : undefined}
          onClick={() => onSelectFolder(folder.id)}
          className={cn("flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-2.5 text-left", focusRing)}
        >
          <FolderIcon className={cn("size-[18px] shrink-0", isActive ? "text-primary" : "text-ink-3")} />
          <span className={cn("truncate text-sm font-medium", isActive ? "text-primary" : "text-ink")}>
            {folder.name}
          </span>
          <span className="ml-auto shrink-0 pl-2 text-[13px] tabular-nums text-ink-3">
            {folder.files.length}
          </span>
        </button>

        {folder.isSystem ? (
          <span className="flex size-9 shrink-0 items-center justify-center text-ink-4" title="System folder">
            <LockIcon className="size-4" />
          </span>
        ) : (
          <RowActions
            label={`Actions for ${folder.name}`}
            actions={[
              {
                label: "Edit",
                icon: PencilIcon,
                host: (
                  <FolderDialog
                    mode="edit"
                    folder={folder}
                    trigger={<Button variant="ghost" size="sm">Edit</Button>}
                  />
                ),
              },
              {
                label: "Delete",
                icon: TrashIcon,
                destructive: true,
                host: <ConfirmDeleteDialog id={folder.id} type="folder" />,
              },
            ]}
          />
        )}
      </div>

      {hasChildren && isOpen ? (
        <ul className="mt-0.5 flex flex-col gap-0.5">
          {children.map((child) => (
            <FolderRow
              key={child.id}
              folder={child}
              depth={depth + 1}
              query={query}
              activeFolderId={activeFolderId}
              onSelectFolder={onSelectFolder}
              openKeys={openKeys}
              onToggle={onToggle}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function FolderList({
  folders,
  activeFolderId,
  onSelectFolder,
  className,
}: {
  folders: FolderNode[];
  activeFolderId: string | null;
  onSelectFolder: (id: string) => void;
  className?: string;
}) {
  const [openKeys, setOpenKeys] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  const toggle = (depth: number, id: string) => {
    const key = `${depth}:${id}`;
    setOpenKeys((previous) => {
      const next = { ...previous };
      for (const existing of Object.keys(next)) {
        if (existing.startsWith(`${depth}:`)) next[existing] = false;
      }
      next[key] = !previous[key];
      return next;
    });
  };

  const visible = useMemo(
    () => (query ? folders.filter((folder) => matches(folder, query)) : folders),
    [folders, query],
  );

  return (
    <DashboardCard title="Folders" className={className}>
      <Input
        aria-label="Search folders"
        placeholder="Search folders"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {visible.length ? (
        <ul className="-mx-1 flex flex-col gap-0.5 xl:max-h-[calc(100vh-340px)] xl:overflow-y-auto">
          {visible.map((folder) => (
            <FolderRow
              key={folder.id}
              folder={folder}
              depth={0}
              query={query}
              activeFolderId={activeFolderId}
              onSelectFolder={onSelectFolder}
              openKeys={openKeys}
              onToggle={toggle}
            />
          ))}
        </ul>
      ) : (
        <EmptyNote>No folders match that search.</EmptyNote>
      )}
    </DashboardCard>
  );
}
