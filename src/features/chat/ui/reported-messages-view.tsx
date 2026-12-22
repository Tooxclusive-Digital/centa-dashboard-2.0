"use client";

import { useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { FilterPills } from "@/shared/ui/filter-pills";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { PersonAvatar } from "@/shared/ui/person-avatar";

import { type ChatReport, chatKeys, useChatAction, useChatReports } from "../api";
import { MessageAttachments } from "./attachments";

type Status = "open" | "resolved" | "all";

const when = (iso: string) => format(parseISO(iso), "d MMM yyyy, HH:mm");

const TITLE = { message: "Chat message", person: "A person", comment: "Comment", post: "Post" };
const WROTE = { message: "Sent it", person: "Was reported", comment: "Wrote it", post: "Posted it" };

/**
 * What people reported: chat messages, comments, posts, or a person. Each is
 * a copy kept as it was when reported: HR never sees the chat it came from.
 */
export function ReportedMessagesView() {
  const [status, setStatus] = useState<Status>("open");
  const { data, isPending, refetch } = useChatReports(status);

  return (
    <>
      <PageHeader title="Reported messages" />
      <p className="-mt-2 max-w-3xl text-sm text-ink-2">
        Chats are private to the people in them. When someone reports a message, a comment, a post or a person, you
        see only that, who it’s about and who reported it. You don’t see the rest of the chat.
      </p>

      <FilterPills
        label="Show"
        value={status}
        onChange={setStatus}
        options={[
          { value: "open", label: "To review" },
          { value: "resolved", label: "Resolved" },
          { value: "all", label: "All" },
        ]}
      />

      {isPending ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-[160px] rounded-[20px]" />
          <Skeleton className="h-[160px] rounded-[20px]" />
        </div>
      ) : !data ? (
        <LoadError message="Reported messages didn’t load." onRetry={() => refetch()} />
      ) : data.length === 0 ? (
        <DashboardCard title={status === "open" ? "Nothing to review" : "No reports"}>
          <EmptyNote>
            {status === "open" ? "No report is waiting for you." : "No reports here yet."}
          </EmptyNote>
        </DashboardCard>
      ) : (
        <ul className="flex flex-col gap-4">
          {data.map((report) => (
            <li key={report.id}>
              <ReportCard report={report} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Person({ person, label }: { person: ChatReport["sender"]; label: string }) {
  const name = person.employeeId ? (
    <Link href={`/dashboard/employees/${person.employeeId}`} className="font-semibold text-ink hover:underline">
      {person.name}
    </Link>
  ) : (
    <span className="font-semibold text-ink">{person.name}</span>
  );
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <PersonAvatar name={person.name} src={person.avatarUrl} size="sm" />
      <div className="min-w-0 text-sm">
        <div className="truncate">{name}</div>
        <div className="truncate text-[13px] text-ink-3">
          {label}
          {person.active ? "" : " · No longer works here"}
        </div>
      </div>
    </div>
  );
}

function ReportCard({ report }: { report: ChatReport }) {
  const qc = useQueryClient();
  const run = useChatAction();
  const [busy, setBusy] = useState(false);
  const resolved = report.status === "resolved";
  const kind = report.kind ?? "message";
  // Older APIs don't say what's gone, and can't take anything down.
  const canRemove = report.removed === false && (kind === "message" || kind === "comment");

  const remove = async () => {
    const done = await run((api) => api.delete(`/api/chat/reports/${report.id}/content`), "Not removed");
    if (!done) return false;
    toast.success("Removed for everyone");
    void qc.invalidateQueries({ queryKey: chatKeys.all });
    void qc.invalidateQueries({ queryKey: ["announcement"] });
    void qc.invalidateQueries({ queryKey: ["announcement-detail"] });
  };

  const toggle = async () => {
    setBusy(true);
    const done = await run(
      (api) => api.patch(`/api/chat/reports/${report.id}`, { status: resolved ? "open" : "resolved" }),
      "Report not updated",
    );
    setBusy(false);
    if (!done) return;
    toast.success(resolved ? "Report reopened" : "Report resolved");
    void qc.invalidateQueries({ queryKey: chatKeys.all });
  };

  return (
    <article className="flex flex-col gap-4 rounded-[20px] border border-line-soft bg-white px-[22px] py-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <Person person={report.sender} label={WROTE[kind]} />
          <Person person={report.reportedBy} label="Reported it" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canRemove ? (
            <ConfirmDialog
              title={`Remove this ${kind}?`}
              description="It’s removed for everyone. You keep this copy with the report."
              confirmLabel="Remove"
              onConfirm={remove}
              trigger={
                <Button variant="outline" size="sm">
                  Remove for everyone
                </Button>
              }
            />
          ) : null}
          <Button variant={resolved ? "outline" : "default"} size="sm" onClick={toggle} isLoading={busy}>
            {resolved ? "Reopen" : "Mark resolved"}
          </Button>
        </div>
      </div>

      {report.body ? (
        <blockquote className="whitespace-pre-wrap break-words rounded-xl border border-line-soft bg-surface px-4 py-3 text-[14.5px] text-ink">
          {report.body}
        </blockquote>
      ) : null}
      {report.attachments.length ? (
        <MessageAttachments
          files={report.attachments}
          onExpired={() => void qc.invalidateQueries({ queryKey: chatKeys.all })}
        />
      ) : null}

      <dl className="grid grid-cols-1 gap-x-8 gap-y-2 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-ink-3">What was reported</dt>
          <dd className="text-ink-2">
            {report.announcementId ? (
              <Link
                href={`/dashboard/announcement/${report.announcementId}`}
                className="font-semibold text-primary hover:underline"
              >
                {kind === "comment" ? "Comment on a post" : TITLE[kind]}
              </Link>
            ) : (
              TITLE[kind]
            )}
            {report.removed ? ", since removed" : ""}
          </dd>
        </div>
        <div>
          <dt className="text-ink-3">Their reason</dt>
          <dd className="text-ink-2">{report.reason || "None given"}</dd>
        </div>
        {report.messageSentAt ? (
          <div>
            <dt className="text-ink-3">{kind === "message" ? "Sent" : "Posted"}</dt>
            <dd className="text-ink-2">{when(report.messageSentAt)}</dd>
          </div>
        ) : null}
        <div>
          <dt className="text-ink-3">{resolved ? "Resolved" : "Reported"}</dt>
          <dd className="text-ink-2">
            {resolved && report.resolvedAt
              ? `${when(report.resolvedAt)}${report.resolvedBy ? ` by ${report.resolvedBy.name}` : ""}`
              : when(report.reportedAt)}
          </dd>
        </div>
      </dl>
    </article>
  );
}
