"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";

/** A count by department, office, status or reason. `id` is null for "none". */
export type Named = { id: string | null; name: string; count: number };

export type HeadcountReport = {
  asOf: string;
  total: number;
  startOfPeriod: number;
  byDepartment: Named[];
  byLocation: Named[];
  byStatus: Named[];
  trend: { month: string; headcount: number; joiners: number; leavers: number }[];
};

export type LeaveKind = "voluntary" | "involuntary" | "other";

export type Joiner = {
  employeeId: string;
  name: string;
  department: string | null;
  jobRole: string | null;
  location: string | null;
  date: string;
};

export type Leaver = Joiner & { kind: LeaveKind; reason: string | null; monthsOfService: number };

export type MovementsReport = {
  from: string;
  to: string;
  joinersCount: number;
  leaversCount: number;
  net: number;
  byMonth: { month: string; joiners: number; leavers: number }[];
  joiners: Joiner[];
  leavers: Leaver[];
};

export type TurnoverReport = {
  from: string;
  to: string;
  averageHeadcount: number;
  leavers: number;
  rate: number;
  voluntary: number;
  voluntaryRate: number;
  involuntary: number;
  involuntaryRate: number;
  other: number;
  earlyLeavers: number;
  byMonth: { month: string; leavers: number; rate: number }[];
  byDepartment: { id: string | null; name: string; averageHeadcount: number; leavers: number; rate: number }[];
  byReason: Named[];
};

export type TenureReport = {
  asOf: string;
  total: number;
  averageMonths: number;
  medianMonths: number;
  buckets: { key: string; label: string; count: number }[];
  byDepartment: { id: string | null; name: string; people: number; averageMonths: number }[];
  people: {
    employeeId: string;
    name: string;
    department: string | null;
    jobRole: string | null;
    location: string | null;
    startDate: string;
    months: number;
  }[];
};

export type Person = { employeeId: string; name: string; department: string | null; count: number };

export type ShoutoutsReport = {
  from: string;
  to: string;
  total: number;
  givers: number;
  recipients: number;
  headcount: number;
  gaveShare: number;
  receivedShare: number;
  byValue: Named[];
  byDepartment: { id: string | null; name: string; people: number; given: number; received: number }[];
  byMonth: { month: string; count: number }[];
  topRecipients: Person[];
  topGivers: Person[];
};

/** Query values: empty ones are left out. */
export type ReportParams = Record<string, string | number | undefined>;

const clean = (params: ReportParams) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== "all"));

/** One report, refetched when its filters change. */
export function useReportData<T>(path: string, params: ReportParams = {}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const query = clean(params);
  return useQuery<T>({
    queryKey: ["report", path, query],
    enabled: Boolean(session?.backendTokens?.accessToken),
    placeholderData: (previous) => previous,
    queryFn: async () => (await axios.get(path, { params: query })).data.data as T,
  });
}

type Option = { id: string; name: string };

/** Departments and offices, for the filters. */
export function useOrgOptions() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const enabled = Boolean(session?.backendTokens?.accessToken);
  const load = (path: string) => async () => {
    try {
      const rows = ((await axios.get(path)).data?.data ?? []) as Option[];
      return rows.map(({ id, name }) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
    } catch {
      return [] as Option[];
    }
  };
  const departments = useQuery({ queryKey: ["report-options", "departments"], enabled, queryFn: load("/api/department") });
  const offices = useQuery({ queryKey: ["report-options", "offices"], enabled, queryFn: load("/api/locations") });
  return { departments: departments.data ?? [], offices: offices.data ?? [] };
}
