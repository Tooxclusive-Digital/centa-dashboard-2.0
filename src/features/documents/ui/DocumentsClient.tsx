"use client";

import { useRef } from "react";

import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useFolders } from "../hooks/use-folders";
import type { FolderItem } from "../types/documents.type";
import { FileTable } from "./FileTable";
import { FolderDialog } from "./FolderDialog";
import { FolderList } from "./FolderList";

type FolderNode = FolderItem & { children?: FolderNode[] };

function findFolderById(nodes: FolderNode[] | undefined, id: string | null): FolderNode | null {
  if (!nodes || !id) return null;
  for (const node of nodes) {
    if (node.id === id) return node;
    const hit = findFolderById(node.children, id);
    if (hit) return hit;
  }
  return null;
}

export default function DocumentsClient() {
  const { folders, isPending, failed, refetch, activeFolderId, setActiveFolderId } = useFolders();
  const nodes = folders as FolderNode[];
  const activeFolder = findFolderById(nodes, activeFolderId);
  const filesRef = useRef<HTMLDivElement>(null);

  /** Only when the first file has scrolled away under the top bar. */
  const toTop = () => {
    const files = filesRef.current;
    if (!files) return;
    const bar = parseFloat(getComputedStyle(files).scrollMarginTop);
    if (files.getBoundingClientRect().top < bar) files.scrollIntoView({ block: "start" });
  };

  return (
    <>
      <PageHeader title="Docs" />

      {isPending ? (
        <Skeleton className="h-[480px] rounded-[20px]" />
      ) : failed ? (
        <LoadError message="Docs didn’t load." onRetry={() => refetch()} />
      ) : nodes.length === 0 ? (
        <DashboardCard title="No folders yet" action={<FolderDialog mode="create" />}>
          <EmptyNote>Create a folder to start storing company files.</EmptyNote>
        </DashboardCard>
      ) : (
        // One frame, two halves: they start and end together. Clipped rather than
        // hidden, or the rows that stay put while you scroll wouldn't.
        <div className="overflow-clip rounded-[20px] border border-line-soft bg-white lg:grid lg:min-h-[480px] lg:grid-cols-[320px_minmax(0,1fr)]">
          <FolderList
            className="border-b border-line-soft lg:border-b-0 lg:border-r"
            folders={nodes}
            activeFolderId={activeFolderId}
            onSelectFolder={(id) => {
              toTop();
              setActiveFolderId(id);
            }}
          />
          <div ref={filesRef} className="min-w-0 scroll-mt-14">
            <FileTable
              key={activeFolderId}
              folderId={activeFolderId}
              title={activeFolder?.name ?? "Files"}
              files={activeFolder?.files ?? []}
              toTop={toTop}
            />
          </div>
        </div>
      )}
    </>
  );
}
