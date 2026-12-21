"use client";

import { useId, useMemo, useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/shared/ui/button";
import { EmptyNote } from "@/shared/ui/dashboard-card";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  LockIcon,
  PencilIcon,
  TrashIcon,
} from "@/shared/ui/icons";
import { RowActions } from "@/shared/ui/row-actions";

import type { FolderItem } from "../types/documents.type";
import { ConfirmDeleteDialog } from "./ConfirmDeleteDialog";
import { FolderDialog } from "./FolderDialog";
import { COLUMN_ROW, FOLDERS_STICKY, LIST_ROW, MORE_BELOW, PaneHead } from "./pane";

type FolderNode = FolderItem & { children?: FolderNode[] };

const matches = (node: FolderNode, query: string): boolean =>
  node.name.toLowerCase().includes(query) ||
  (node.children?.some((child) => matches(child, query)) ?? false);

function FolderRow({
  folder,
  depth,
  nested,
  query,
  activeFolderId,
  onSelectFolder,
  openKeys,
  onToggle,
}: {
  folder: FolderNode;
  depth: number;
  /** Some folder holds others, so every row leaves room for the arrow. */
  nested: boolean;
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
          "flex items-center border-b border-line-faint pr-2 transition-colors",
          LIST_ROW,
          isActive ? "bg-primary-soft" : "hover:bg-subtle",
        )}
        style={{ paddingLeft: (nested ? 8 : 16) + depth * 20 }}
      >
        {nested ? (
          hasChildren ? (
            <button
              type="button"
              aria-expanded={isOpen}
              aria-label={isOpen ? `Collapse ${folder.name}` : `Expand ${folder.name}`}
              onClick={() => onToggle(depth, folder.id)}
              className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg text-ink-3", focusRing)}
            >
              <Chevron className="size-4" strokeWidth={2} />
            </button>
          ) : (
            <span className="size-7 shrink-0" />
          )
        ) : null}

        <button
          type="button"
          aria-current={isActive ? "true" : undefined}
          onClick={() => onSelectFolder(folder.id)}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary/40"
        >
          <FolderIcon className={cn("size-[18px] shrink-0", isActive ? "text-primary" : "text-ink-3")} />
          <span
            title={folder.name}
            className={cn("truncate text-sm font-medium", isActive ? "text-primary" : "text-ink")}
          >
            {folder.name}
          </span>
          <span className="ml-auto shrink-0 px-2 text-[13px] tabular-nums text-ink-3">
            {folder.files.length}
            <span className="sr-only">{folder.files.length === 1 ? " file" : " files"}</span>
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
        <ul>
          {children.map((child) => (
            <FolderRow
              key={child.id}
              folder={child}
              depth={depth + 1}
              nested={nested}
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

/** The left half of Docs: every folder, with how many files each holds. */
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
  const titleId = useId();
  const nested = folders.some((folder) => folder.children?.length);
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
    <section aria-labelledby={titleId} className={cn("min-w-0", className)}>
      <div className={cn("flex flex-col", FOLDERS_STICKY)}>
        <PaneHead
          id={titleId}
          title="Folders"
          search={search}
          onSearch={setSearch}
          searchLabel="Search folders"
          searchClassName="w-[180px]"
        />
        <div
          className={cn(
            "flex shrink-0 items-center justify-between border-b border-line-faint bg-subtle pr-4 text-[13px] font-semibold text-ink-2",
            nested ? "pl-9" : "pl-4",
            COLUMN_ROW,
          )}
        >
          <span aria-hidden="true">Name</span>
          {/* Level with the files' own upload button. */}
          <FolderDialog
            mode="create"
            trigger={
              <Button variant="outline" size="sm" className="h-8">
                <FolderIcon />
                New folder
              </Button>
            }
          />
        </div>
        {visible.length ? (
          // On a phone the files come below, so a long list shows five and a half and scrolls.
          <ul className={cn("max-h-[286px] min-h-0 overflow-y-auto lg:max-h-none", MORE_BELOW)}>
            {visible.map((folder) => (
              <FolderRow
                key={folder.id}
                folder={folder}
                depth={0}
                nested={nested}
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
      </div>
    </section>
  );
}
