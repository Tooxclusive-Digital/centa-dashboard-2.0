"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "@/lib/axios";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Settings } from "lucide-react";
import Loading from "./loading";
import PageHeader from "./page-header";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { cn } from "@/lib/utils";
import { focusRing } from "./focus-ring";
import { ArrowRightIcon, CheckIcon } from "./icons";

export type TaskStatus = "todo" | "inProgress" | "done" | "skipped" | "blocked";

export type ChecklistResponse = {
  tasks: Record<string, TaskStatus>;
  required: string[];
  completed: boolean;
  disabledWhenComplete: boolean;
};

export type TaskMeta = {
  /** Human label shown in the list */
  label: string;
  /** Short description shown under the label */
  description?: string;
  /** Icon component (lucide/react-icons/etc.) */
  icon?: React.ElementType;
  /** Optional deep link to navigate on click */
  url?: string;
  /** Explicitly mark required; if omitted we’ll infer from API “required” array */
  required?: boolean;
  /** lightweight flags; we'll use "extra" to mark optional payroll extras */
  tags?: string[]; // e.g. ["extra"]
};

type ChecklistCardProps = {
  /** Title for the card header */
  title: string;
  /** API path to fetch checklist payload (e.g. "/api/checklist/payroll/progress") */
  fetchUrl: string;
  /** React Query key to cache this checklist */
  queryKey: (string | number)[];
  /** Map of metadata by task key */
  taskMeta: Record<string, TaskMeta>;
  /** Show the module-complete banner (default true) */
  showCompleteBanner?: boolean;
  /** If true, query waits for session token */
  requireSessionToken?: boolean;
};

function StatusPill({ status }: { status: TaskStatus }) {
  if (status === "done") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-ink">
        <CheckIcon className="size-3.5" strokeWidth={2.6} />
        Done
      </span>
    );
  }
  return (
    <span className="inline-flex size-9 items-center justify-center rounded-[10px] text-primary transition-colors group-hover:bg-primary-soft">
      <ArrowRightIcon className="size-[18px]" strokeWidth={2} />
    </span>
  );
}

export default function ChecklistCard({
  title,
  fetchUrl,
  queryKey,
  taskMeta,
  requireSessionToken = true,
}: ChecklistCardProps) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();

  const fetchChecklist = async (): Promise<ChecklistResponse | null> => {
    try {
      const res = await axios.get(fetchUrl);
      return res.data.data as ChecklistResponse;
    } catch (error) {
      if (isAxiosError(error) && error.response) return null;
      return null;
    }
  };

  const enabled = requireSessionToken
    ? !!session?.backendTokens?.accessToken
    : true;

  const { data, isLoading, isError } = useQuery({
    queryKey,
    queryFn: fetchChecklist,
    enabled,
  });

  const updateExtraDone = useUpdateMutation({
    endpoint: "/api/checklist/done",
    refetchKey: queryKey.map((k) => k.toString()).join(" "),
  });
  const handleMarkExtraDone = async (key: string) => {
    await updateExtraDone({ key });
  };

  if (isLoading) return <Loading />;

  if (isError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>Couldn’t load checklist.</CardContent>
      </Card>
    );
  }

  const { tasks = {}, required = [] } = data || {};

  // Normalize entries and sort: required first, then optional
  const entries = Object.entries(tasks).map(([key, status]) => {
    const meta = taskMeta[key] ?? {
      label: key,
      description: "—",
      icon: Settings,
    };
    const Icon = meta.icon ?? Settings;
    const isRequired = meta.required ?? required.includes(key);
    return { key, status, meta, Icon, isRequired };
  });

  // preserve API order
  const sorted = entries;
  const doneCount = entries.filter((e) => e.status === "done").length;
  const total = entries.length;
  const rowLink = cn(
    "group block transition-colors hover:bg-[#F8FAFB] focus-visible:rounded-xl",
    focusRing,
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={title}
        description="Work through these in order to get this part of Centa ready. Required steps come first."
      />
      {!isLoading && (
        <Card className="overflow-hidden">
          {total > 0 ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[#EEF1F3] px-5 py-4 sm:px-6">
              <span className="text-sm font-semibold text-ink">
                {doneCount} of {total} done
              </span>
              <div
                role="progressbar"
                aria-label={`${title} progress`}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={doneCount}
                className="h-1.5 min-w-[160px] flex-1 overflow-hidden rounded-full bg-[#EDF0F2] sm:max-w-[320px]"
              >
                <div
                  className="h-1.5 rounded-full bg-primary transition-[width]"
                  style={{ width: `${(doneCount / total) * 100}%` }}
                />
              </div>
            </div>
          ) : null}
          <CardContent className="p-0">
            <ul className="divide-y divide-[#EEF1F3]">
              {sorted.map(({ key, status, meta, Icon, isRequired }) => {
                const isExtra = meta.tags?.includes("extra") ?? false;
                const done = status === "done";
                const line = (
                  <div className="flex items-center gap-4 px-5 py-4 sm:px-6">
                    <span
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl [&_svg]:size-[22px]",
                        done
                          ? "bg-success-soft text-success-ink"
                          : "bg-primary-soft text-primary",
                      )}
                    >
                      <Icon />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "text-[15px] font-semibold",
                            done ? "text-ink-2" : "text-ink",
                          )}
                        >
                          {meta.label}
                        </span>
                        {isRequired && !done && (
                          <Badge variant="outline" className="h-6 px-2 text-[11.5px]">
                            Required
                          </Badge>
                        )}
                      </div>
                      {meta.description && (
                        <p className="mt-1 text-[13.5px] leading-snug text-ink-3">
                          {meta.description}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      <StatusPill status={status} />
                    </div>
                  </div>
                );

                // If it's an extra and not done yet, clicking should mark it done immediately.
                if (isExtra && status !== "done") {
                  return (
                    <li key={key}>
                      <Link
                        href={meta.url ?? "#"}
                        className={rowLink}
                        onClick={() => handleMarkExtraDone(key)}
                      >
                        {line}
                      </Link>
                    </li>
                  );
                }

                // If url present, make whole row a link (accessible)
                return meta.url ? (
                  <li key={key}>
                    <Link
                      href={meta.url}
                      className={rowLink}
                    >
                      {line}
                    </Link>
                  </li>
                ) : (
                  <li key={key}>{line}</li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
