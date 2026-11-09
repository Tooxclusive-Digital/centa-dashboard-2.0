"use client";

import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";

import { useFolders } from "../hooks/use-folders";
import type { FolderItem } from "../types/documents.type";
import { FileTable } from "./FileTable";
import { FolderDialog } from "./FolderDialog";
import { FolderList } from "./FolderList";
import { UploadDocumentDialog } from "./UploadDocumentDialog";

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

  return (
    <>
      <PageHeader title="Documents" description="Company files, organised into folders.">
        <FolderDialog mode="create" />
        <UploadDocumentDialog folderId={activeFolderId} />
      </PageHeader>

      {isPending ? (
        <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-12">
          <Skeleton className="h-[420px] rounded-[20px] xl:col-span-4" />
          <Skeleton className="h-[420px] rounded-[20px] xl:col-span-8" />
        </div>
      ) : failed ? (
        <LoadError message="Documents didn’t load." onRetry={() => refetch()} />
      ) : nodes.length === 0 ? (
        <DashboardCard title="No folders yet">
          <EmptyNote>Create a folder to start storing company files.</EmptyNote>
        </DashboardCard>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12">
          <FolderList
            className="xl:col-span-4"
            folders={nodes}
            activeFolderId={activeFolderId}
            onSelectFolder={setActiveFolderId}
          />
          <section className="min-w-0 xl:col-span-8">
            <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">
              {activeFolder?.name ?? "Files"}
            </h2>
            <FileTable files={activeFolder?.files ?? []} />
          </section>
        </div>
      )}
    </>
  );
}
