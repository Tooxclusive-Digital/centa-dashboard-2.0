"use client";

import { useState } from "react";
import { format } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import { toast } from "sonner";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { LoadError } from "@/shared/ui/load-error";
import { StatusBadge } from "@/shared/ui/status-badge";
import { Textarea } from "@/shared/ui/textarea";
import { extractErrorMessage } from "@/shared/utils/errorHandler";

type CandidateMessage = {
  id: string;
  subject: string;
  body: string;
  toEmail: string;
  replyTo: string | null;
  status: "sent" | "failed";
  createdAt: string;
  sentByFirstName: string | null;
  sentByLastName: string | null;
};

/**
 * Email to a candidate from CentaHR, in your name. Replies come back to
 * your own inbox.
 */
export function CandidateMessages({
  candidateId,
  applicationId,
  candidateName,
  candidateEmail,
}: {
  candidateId: string;
  applicationId: string;
  candidateName: string;
  candidateEmail: string;
}) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const key = ["candidate-messages", candidateId];

  const messages = useQuery<CandidateMessage[]>({
    queryKey: key,
    enabled: Boolean(session?.backendTokens?.accessToken),
    // This route answers with the list itself, not wrapped in { data }.
    queryFn: async () => (await axios.get(`/api/candidates/${candidateId}/messages`)).data,
  });

  const send = useMutation({
    mutationFn: () =>
      axios.post(`/api/candidates/${candidateId}/messages`, {
        subject: subject.trim(),
        body,
        applicationId,
      }),
    onSuccess: () => {
      setSubject("");
      setBody("");
      toast.success(`Sent to ${candidateName}`);
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const ready = subject.trim().length > 0 && body.trim().length > 0;

  return (
    <div className="flex flex-col gap-5">
      <DashboardCard
        title="New message"
        description="Sent from CentaHR in your name. Replies go to your own inbox."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (ready) send.mutate();
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="message-to">To</Label>
            <Input id="message-to" value={`${candidateName} <${candidateEmail}>`} disabled />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="message-subject">Subject</Label>
            <Input
              id="message-subject"
              value={subject}
              maxLength={255}
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="message-body">Message</Label>
            <Textarea
              id="message-body"
              rows={7}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
          <Button type="submit" className="self-start" disabled={!ready} isLoading={send.isPending}>
            Send
          </Button>
        </form>
      </DashboardCard>

      <DashboardCard title="Sent">
        {messages.isPending ? (
          <Skeleton className="h-24 rounded-[14px]" />
        ) : messages.isError ? (
          <LoadError message="Messages didn’t load." onRetry={() => messages.refetch()} />
        ) : !messages.data?.length ? (
          <EmptyNote>Nothing sent to {candidateName} from CentaHR yet.</EmptyNote>
        ) : (
          <ul className="flex flex-col">
            {messages.data.map((message) => (
              <li
                key={message.id}
                className="flex flex-col gap-2 border-t border-line-faint py-4 first:border-t-0 first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink">{message.subject}</p>
                  {message.status === "failed" ? (
                    <StatusBadge status="rejected" label="Not sent" />
                  ) : null}
                </div>
                <p className="text-[13px] text-ink-3">
                  {[message.sentByFirstName, message.sentByLastName].filter(Boolean).join(" ") ||
                    "Someone"}{" "}
                  · {format(new Date(message.createdAt), "d MMM yyyy, HH:mm")}
                </p>
                <p className="whitespace-pre-wrap text-sm text-ink-2">{message.body}</p>
              </li>
            ))}
          </ul>
        )}
      </DashboardCard>
    </div>
  );
}
