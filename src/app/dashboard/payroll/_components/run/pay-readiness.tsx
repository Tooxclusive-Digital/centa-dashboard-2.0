"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { useQuery } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { useSession } from "next-auth/react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import type { EmployeeGap } from "@/features/employees/core/missing-details";
import { MissingLinks } from "@/features/employees/core/ui/missing-links";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Badge } from "@/shared/ui/badge";
import { DataTable, type DataTableMobileRowProps } from "@/shared/ui/data-table";
import { focusRing } from "@/shared/ui/focus-ring";
import { CheckCircleIcon } from "@/shared/ui/icons";
import { MobileRow } from "@/shared/ui/mobile-row";

type Person = {
  id: string;
  name: string;
  email: string;
  jobRole: string | null;
  department: string | null;
  missing: EmployeeGap[];
  onboarding: boolean;
  /** The run would leave them out: no salary yet, or still onboarding. */
  leftOut: boolean;
};

type Readiness = {
  payDate: string;
  ready: number;
  leftOut: number;
  people: Person[];
  /** Their first day is after the month being paid, so there's nothing to sort out yet. */
  startLater?: { id: string; name: string; startDate: string }[];
};

const peopleCount = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

/** Who to sort out before a run on this date. */
export function usePayReadiness(payDate: string | undefined, enabled = true) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["payroll", "readiness", payDate],
    queryFn: async () =>
      (await axios.get("/api/payroll/readiness", { params: { date: payDate } })).data.data as Readiness,
    enabled: enabled && Boolean(payDate && session?.backendTokens?.accessToken),
  });
}

const RunBadge = ({ person }: { person: Person }) => (
  <Badge variant={person.leftOut ? "rejected" : "pending"} className="normal-case">
    {person.leftOut ? "Left out" : "In the run"}
  </Badge>
);

function ToFix({ person }: { person: Person }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <MissingLinks employeeId={person.id} name={person.name} missing={person.missing} />
      {person.onboarding ? (
        <Link
          href="/dashboard/employees/onboarding"
          aria-label={`${person.name} is still onboarding. See onboarding`}
          className={cn(
            "inline-flex min-h-7 items-center rounded-full bg-warning-soft px-2.5 py-1 text-[12.5px] font-semibold text-warning-ink no-underline hover:underline",
            focusRing,
          )}
        >
          Still onboarding
        </Link>
      ) : null}
    </span>
  );
}

const columns: ColumnDef<Person>[] = [
  {
    accessorKey: "name",
    header: "Person",
    cell: ({ row: { original: person } }) => (
      <span className="flex min-w-0 flex-col">
        <Link
          href={`/dashboard/employees/${person.id}`}
          className={cn("self-start truncate rounded-sm font-semibold text-ink no-underline hover:underline", focusRing)}
        >
          {person.name}
        </Link>
        <span className="truncate text-[13px] font-normal text-ink-3">
          {[person.jobRole, person.department].filter(Boolean).join(" · ") || person.email}
        </span>
      </span>
    ),
  },
  {
    accessorKey: "leftOut",
    header: "This run",
    cell: ({ row }) => <RunBadge person={row.original} />,
  },
  {
    id: "missing",
    accessorFn: (person) => person.missing.length,
    header: "Still to add",
    cell: ({ row }) => <ToFix person={row.original} />,
  },
];

const PersonMobileRow = ({ row: { original: person } }: DataTableMobileRowProps<Person>) => (
  <MobileRow
    title={person.name}
    subtitle={person.jobRole ?? person.email}
    trailing={<RunBadge person={person} />}
  >
    <ToFix person={person} />
  </MobileRow>
);

/** "Ada Obi starts on 12 January 2027, so they aren't in this run." */
function StartLaterNote({ readiness: { startLater = [], payDate } }: { readiness: Readiness }) {
  if (!startLater.length) return null;
  const [first, second] = startLater;
  const month = format(parseISO(payDate), "MMMM yyyy");
  return (
    <p className="text-sm text-ink-2">
      {startLater.length === 1
        ? `${first.name} starts on ${format(parseISO(first.startDate), "d MMMM yyyy")}, so they aren’t in this run.`
        : `${first.name} and ${startLater.length === 2 ? second.name : `${startLater.length - 1} others`} start after ${month}, so they aren’t in this run.`}
    </p>
  );
}

/**
 * Before a run: who it would leave out, and who it pays without a pay group
 * or a bank account to pay into, each with a link to fix it.
 */
export function PayReadiness({ payDate }: { payDate?: string }) {
  const { data } = usePayReadiness(payDate);
  // The run works without this list, so a failure here says nothing.
  if (!data?.people) return null;

  if (!data.people.length) {
    return (
      <div className="flex flex-col gap-1">
        {data.ready ? (
          <p className="flex items-center gap-2 text-sm text-ink-2">
            <CheckCircleIcon className="size-5 text-success-ink" />
            {data.ready === 1 ? "1 person is" : `All ${data.ready} people are`} ready to be paid.
          </p>
        ) : null}
        <StartLaterNote readiness={data} />
      </div>
    );
  }

  return (
    <section aria-labelledby="readiness-title" className="flex flex-col gap-1">
      <h2 id="readiness-title" className="text-base font-semibold text-ink">
        Sort out before you run payroll
      </h2>
      <p className="text-sm text-ink-2">
        {peopleCount(data.ready)} will be paid.
        {data.leftOut
          ? ` ${peopleCount(data.leftOut)} will be left out until they have a salary and have finished onboarding.`
          : " Some still need a pay group or a bank account."}
      </p>
      <StartLaterNote readiness={data} />
      <DataTable
        columns={columns}
        data={data.people}
        getRowId={(person) => person.id}
        mobileRow={PersonMobileRow}
        preserveOrder
        disableRowSelection
        showSearch={data.people.length > 10}
      />
    </section>
  );
}

/** While reviewing a run: who isn't in it, and what to do about it. */
export function LeftOutNote({ payDate }: { payDate?: string }) {
  const { data } = usePayReadiness(payDate);
  const leftOut = (data?.people ?? []).filter((person) => person.leftOut);
  if (!leftOut.length) return null;
  const [first, second] = leftOut;
  const names =
    leftOut.length === 1
      ? first.name
      : leftOut.length === 2
        ? `${first.name} and ${second.name}`
        : `${first.name} and ${leftOut.length - 1} others`;
  return (
    <p role="status" className="rounded-2xl bg-warning-soft px-4 py-3 text-sm text-warning-ink">
      <strong className="font-semibold">{names}</strong> {leftOut.length === 1 ? "isn’t" : "aren’t"} in this run: no salary
      yet, or still onboarding. Put that right on their profile, then choose Sync payroll to add them.
    </p>
  );
}
