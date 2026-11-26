"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import BackButton from "@/shared/ui/back-button";
import { Button } from "@/shared/ui/button";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { CardLink, DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { DetailRow } from "@/shared/ui/detail-row";
import { Avatars } from "@/shared/ui/avatars";
import { PencilIcon, XCircleIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { Progress } from "@/shared/ui/progress";
import { StatusBadge } from "@/shared/ui/status-badge";
import type {
  OffboardingConfig,
  OffboardingDetail,
} from "@/types/offboarding/offboarding.type";

import AssignMangerModal from "../../_components/AssignManagerModal";
import DownloadRecordMenu from "./DownloadRecordMenu";
import { ChecklistPicker } from "./ChecklistPicker";
import { EditOffboardingDialog } from "./EditOffboardingDialog";
import { OffboardingTasks } from "./OffboardingTasks";
import { daysUntil, formatDate, lastDayNote, offboardingStage } from "./offboarding-dates";

const COLUMNS = "grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12";
const MAIN = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-8";
const SIDE = "flex min-w-0 flex-col gap-4 sm:gap-5 xl:col-span-4";

const LIST = "/dashboard/employees/offboarding";

export function useOffboardingConfig() {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  return useQuery<OffboardingConfig>({
    queryKey: ["offboarding-config"],
    queryFn: async () => (await axios.get("/api/offboarding-config")).data.data,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });
}

function DetailSkeleton() {
  return (
    <>
      <Skeleton className="h-10 w-72" />
      <div className={COLUMNS}>
        <div className={MAIN}>
          <Skeleton className="h-[140px] rounded-[20px]" />
          <Skeleton className="h-[360px] rounded-[20px]" />
        </div>
        <div className={SIDE}>
          <Skeleton className="h-[260px] rounded-[20px]" />
          <Skeleton className="h-[220px] rounded-[20px]" />
        </div>
      </div>
    </>
  );
}

/** One leaver's offboarding: their last day, the tasks, and what to sort out. */
export function OffboardingDetailView({ id }: { id: string }) {
  const axios = useAxiosAuth();
  const router = useRouter();
  const { data: session } = useSession();
  const [editing, setEditing] = useState(false);

  const {
    data: offboarding,
    isPending,
    refetch,
  } = useQuery<OffboardingDetail | null>({
    queryKey: ["offboarding", id],
    queryFn: async () => (await axios.get(`/api/offboarding/${id}`)).data.data,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });
  const { data: config } = useOffboardingConfig();

  const cancel = useCreateMutation({
    endpoint: `/api/offboarding/${id}/cancel`,
    successMessage: "Offboarding cancelled",
    refetchKey: "offboarding-sessions",
    onSuccess: () => router.push(LIST),
  });

  return (
    <>
      <BackButton href={LIST} label="Back to offboarding" className="mb-0" />

      {isPending ? (
        <DetailSkeleton />
      ) : !offboarding ? (
        <LoadError message="This offboarding didn’t load." onRetry={() => refetch()} />
      ) : (
        <>
          <PageHeader
            title={offboarding.employee.name}
            description={[offboarding.employee.jobRole, offboarding.employee.department]
              .filter(Boolean)
              .join(" · ")}
          >
            <DownloadRecordMenu
              employeeId={offboarding.employee.id}
              employeeName={offboarding.employee.name}
            />
            <Button variant="outline" onClick={() => setEditing(true)}>
              <PencilIcon />
              Edit
            </Button>
            {offboarding.leftAt ? null : (
              <ConfirmDialog
                title="Cancel this offboarding?"
                description={`${offboarding.employee.firstName} stays employed, and the offboarding and its tasks are deleted.`}
                confirmLabel="Cancel offboarding"
                cancelLabel="Keep it"
                onConfirm={async () => Boolean(await cancel({}))}
                trigger={
                  <Button variant="outline" className="text-danger hover:text-danger">
                    <XCircleIcon />
                    Cancel offboarding
                  </Button>
                }
              />
            )}
          </PageHeader>

          <div className={COLUMNS}>
            <div className={MAIN}>
              <Summary offboarding={offboarding} />
              {offboarding.status === "pending" ? (
                <ConfirmPending offboarding={offboarding} config={config} />
              ) : (
                <OffboardingTasks offboarding={offboarding} />
              )}
              {offboarding.notes ? (
                <DashboardCard title="Notes">
                  <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-ink-2">
                    {offboarding.notes}
                  </p>
                </DashboardCard>
              ) : null}
            </div>
            <div className={SIDE}>
              <LeaverCard offboarding={offboarding} />
              <DetailsCard offboarding={offboarding} />
              <BeforeTheyGo offboarding={offboarding} />
            </div>
          </div>

          <EditOffboardingDialog
            offboarding={offboarding}
            config={config}
            open={editing}
            onOpenChange={setEditing}
          />
        </>
      )}
    </>
  );
}

function Summary({ offboarding }: { offboarding: OffboardingDetail }) {
  const left = Boolean(offboarding.leftAt);
  const stage = offboardingStage(offboarding.status, left);
  const { completed, total, percent } = offboarding.progress;
  const days = daysUntil(offboarding.terminationDate);

  return (
    <section
      aria-label="Summary"
      className="grid gap-5 rounded-[20px] border border-line-soft bg-white px-[22px] py-[22px] sm:grid-cols-3 sm:px-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium text-ink-2">Last day</h2>
        <p className="font-display text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          {formatDate(offboarding.terminationDate)}
        </p>
        <p className={days < 0 && !left ? "text-[13px] text-warning-ink" : "text-[13px] text-ink-3"}>
          {lastDayNote(offboarding.terminationDate, left)}
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium text-ink-2">Tasks</h2>
        <p className="font-display text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink tabular-nums">
          {total ? `${completed} of ${total}` : "None"}
        </p>
        {total ? <Progress value={percent} className="mt-1.5 h-1.5" /> : null}
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-sm font-medium text-ink-2">Status</h2>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <StatusBadge status={stage.badge} label={stage.label} />
          {left ? <StatusBadge status="archived" label="Left" /> : null}
        </div>
        <p className="text-[13px] text-ink-3">
          {left
            ? `Left on ${formatDate(offboarding.leftAt)}; their sign-in no longer works.`
            : offboarding.status === "pending"
              ? "Nothing happens until it’s confirmed."
              : "Their status changes and sign-in stops the day after their last day."}
        </p>
      </div>
    </section>
  );
}

/** A started-but-unconfirmed offboarding (the old two-step flow): pick tasks, confirm. */
function ConfirmPending({
  offboarding,
  config,
}: {
  offboarding: OffboardingDetail;
  config: OffboardingConfig | undefined;
}) {
  const queryClient = useQueryClient();
  const [ids, setIds] = useState<string[] | null>(null);
  const chosen = ids ?? config?.checklist.map((c) => c.id) ?? [];

  const confirm = useCreateMutation({
    endpoint: `/api/offboarding/${offboarding.id}/details`,
    successMessage: "Offboarding confirmed",
    refetchKey: "offboarding-sessions",
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["offboarding", offboarding.id] }),
  });

  return (
    <DashboardCard
      title="Not confirmed yet"
      description={`Choose the tasks for ${offboarding.employee.firstName}’s offboarding and confirm it. Until then nothing happens.`}
    >
      <ChecklistPicker items={config?.checklist ?? []} value={chosen} onChange={setIds} />
      <Button
        className="self-start"
        disabled={!config}
        onClick={() => confirm({ checklistItemIds: chosen })}
      >
        Confirm offboarding
      </Button>
    </DashboardCard>
  );
}

function LeaverCard({ offboarding }: { offboarding: OffboardingDetail }) {
  const { employee } = offboarding;
  return (
    <DashboardCard
      title="Leaving"
      action={<CardLink href={`/dashboard/employees/${employee.id}`}>View profile</CardLink>}
    >
      <div className="flex items-center gap-3.5">
        <Avatars name={employee.name} src={employee.avatarUrl ?? undefined} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-[15.5px] font-semibold text-ink">{employee.name}</p>
          {employee.email ? (
            <p className="truncate text-[13px] text-ink-3">{employee.email}</p>
          ) : null}
        </div>
      </div>
      <dl className="flex flex-col">
        <DetailRow label="Employee number">{employee.employeeNumber || "–"}</DetailRow>
        <DetailRow label="Department">{employee.department || "–"}</DetailRow>
        <DetailRow label="Manager">{employee.manager?.name || "–"}</DetailRow>
        <DetailRow label="Started">{formatDate(employee.employmentStartDate)}</DetailRow>
      </dl>
    </DashboardCard>
  );
}

function DetailsCard({ offboarding }: { offboarding: OffboardingDetail }) {
  return (
    <DashboardCard title="Details">
      <dl className="flex flex-col">
        <DetailRow label="Type">{offboarding.terminationType || "–"}</DetailRow>
        <DetailRow label="Reason">{offboarding.terminationReason || "–"}</DetailRow>
        <DetailRow label="Would rehire">{offboarding.eligibleForRehire ? "Yes" : "No"}</DetailRow>
        <DetailRow label="Leaves as">
          {offboarding.leaverStatus === "resigned" ? "Resigned" : "Terminated"}
        </DetailRow>
        <DetailRow label="Offboarding started">{formatDate(offboarding.startedAt)}</DetailRow>
      </dl>
    </DashboardCard>
  );
}

type LeaveBalance = {
  leaveTypeId: string;
  leaveTypeName: string;
  entitlement: string | number | null;
  used: string | number | null;
  balance: string | number | null;
};

/** People who report to them, and leave they haven't taken. */
function BeforeTheyGo({ offboarding }: { offboarding: OffboardingDetail }) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const [moving, setMoving] = useState<string | null>(null);
  const employeeId = offboarding.employee.id;

  const { data: balances, isPending } = useQuery<LeaveBalance[]>({
    queryKey: ["leave-balance", employeeId],
    queryFn: async () => (await axios.get(`/api/leave-balance/employee/${employeeId}`)).data.data,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });
  const remaining = (balances ?? []).filter((b) => Number(b.balance) > 0);
  const reports = offboarding.directReports;

  return (
    <DashboardCard title="Before they go">
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-ink">
          {reports.length
            ? `${reports.length} ${reports.length === 1 ? "person reports" : "people report"} to ${offboarding.employee.firstName}`
            : "Direct reports"}
        </h3>
        {reports.length ? (
          <>
            <p className="text-[13px] text-ink-3">Give each a new manager before the last day.</p>
            <ul className="flex flex-col">
              {reports.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-3 border-t border-line-faint py-2.5 first:border-t-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{r.name}</p>
                    {r.jobRole ? <p className="truncate text-[13px] text-ink-3">{r.jobRole}</p> : null}
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setMoving(r.id)}>
                    New manager
                  </Button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <EmptyNote>No one reports to them.</EmptyNote>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-ink">Leave not taken</h3>
        {isPending ? (
          <Skeleton className="h-10" />
        ) : remaining.length ? (
          <>
            <dl className="flex flex-col">
              {remaining.map((b) => (
                <DetailRow key={b.leaveTypeId} label={b.leaveTypeName}>
                  {Number(b.balance)} {Number(b.balance) === 1 ? "day" : "days"}
                </DetailRow>
              ))}
            </dl>
            <p className="text-[13px] text-ink-3">Settle it in their final pay.</p>
          </>
        ) : (
          <EmptyNote>No leave left this year.</EmptyNote>
        )}
      </div>

      <AssignMangerModal
        isOpen={moving !== null}
        employeeId={moving ?? undefined}
        onClose={() => {
          setMoving(null);
          queryClient.invalidateQueries({ queryKey: ["offboarding", offboarding.id] });
        }}
      />
    </DashboardCard>
  );
}
