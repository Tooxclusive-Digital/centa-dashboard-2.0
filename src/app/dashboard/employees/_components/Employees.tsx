"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmployeesTable, MissingDetailsTable, type IncompleteEmployee } from "@/features/employees/core/ui/employees.table";
import type { EmployeeGap } from "@/features/employees/core/missing-details";
import { Button } from "@/shared/ui/button";
import { Upload } from "lucide-react";
import { EmployeesCards } from "@/features/employees/core/ui/employee.card";
import { Employee } from "@/types/employees.type";
import { EmployeesExportMenu } from "./EmployeesExportMenu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import Loading from "@/shared/ui/loading";
import PageHeader from "@/shared/ui/page-header";
import { useSession } from "next-auth/react";
import { isAxiosError } from "@/lib/axios";
import Link from "next/link";
import { UserPlusIcon } from "@/shared/ui/icons";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import EmptyState from "@/shared/ui/empty-state";
import { HiUsers } from "react-icons/hi2";

const Employees = () => {
  const [activeTab, setActiveTab] = useState("all");

  const { data: session, status } = useSession();
  const axiosInstance = useAxiosAuth();

  const fetchEmployees = async () => {
    try {
      const res = await axiosInstance.get("/api/employees/all");
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return [];
      }
    }
  };

  const {
    data: employees,
    isLoading: loadingEmployees,
    isError: errorEmployees,
  } = useQuery<Employee[]>({
    queryKey: ["employees"],
    queryFn: fetchEmployees,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  // Leavers, fetched when their tab is opened.
  const { data: formerEmployees, isLoading: loadingFormer } = useQuery<Employee[]>({
    queryKey: ["employees", "former"],
    queryFn: async () => {
      const res = await axiosInstance.get("/api/employees/all", {
        params: { status: "former" },
      });
      return res.data.data;
    },
    enabled: Boolean(session?.backendTokens?.accessToken) && activeTab === "former",
  });

  // What each person's record still needs. The list works without it.
  const { data: missing } = useQuery<{ id: string; missing: EmployeeGap[] }[]>({
    queryKey: ["employees", "missing-details"],
    queryFn: async () => (await axiosInstance.get("/api/employees/missing-details")).data.data,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  if (status === "loading" || loadingEmployees) return <Loading />;
  if (errorEmployees) return <p>Error loading data</p>;

  const allEmployees = Array.isArray(employees) ? employees : [];

  // ✅ tab keys
  const statuses = Array.from(
    new Set(allEmployees.map((e) => e.employmentStatus).filter(Boolean)),
  ).sort();

  const missingById = new Map((Array.isArray(missing) ? missing : []).map((person) => [person.id, person.missing]));
  const incomplete: IncompleteEmployee[] = allEmployees.flatMap((person) => {
    const gaps = missingById.get(person.id);
    return gaps?.length ? [{ ...person, missing: gaps }] : [];
  });

  // Everyone still employed, by status, then anyone with details to add, then the people who have left.
  const tabs = ["all", ...statuses, ...(incomplete.length ? ["missing"] : []), "former"];
  // Once the last gap is filled the tab goes, so fall back to everyone.
  const tab = tabs.includes(activeTab) ? activeTab : "all";

  const dataByTab = (tab: string) =>
    tab === "all"
      ? allEmployees
      : tab === "former"
        ? (formerEmployees ?? [])
        : tab === "missing"
          ? incomplete
        : allEmployees.filter((e) => e.employmentStatus === tab);

  // ✅ human-friendly labels
  const statusLabel: Record<string, string> = {
    active: "Active",
    probation: "Probation",
    on_leave: "On Leave",
    onboarding: "Onboarding",
    inactive: "Inactive",
    resigned: "Resigned",
    terminated: "Terminated",
  };

  return (
    <section>
      <PageHeader title="Employees">
        <EmployeesExportMenu />

        <Button variant="outline" asChild>
          <Link href="/dashboard/employees/upload">
            <Upload size={16} />
            Upload employees
          </Link>
        </Button>

        <Button asChild>
          <Link href="/dashboard/employees/invite">
            <UserPlusIcon className="size-4" strokeWidth={2} />
            Add employee
          </Link>
        </Button>
      </PageHeader>

      {/* Conditionally rendered Employee Cards above Tabs */}
      {/* Headcount and pay are about people still here. */}
      {allEmployees.length > 0 && tab !== "former" && (
        <div className="mt-6 sm:mt-7">
          <EmployeesCards data={dataByTab(tab)} />
        </div>
      )}

      {allEmployees.length === 0 ? (
        <div className="flex min-h-[70vh] items-center justify-center">
          <EmptyState
            title="No Employees Found"
            description="It seems you haven't added any employees yet. Start by adding your first employee."
            icon={<HiUsers />}
          />
        </div>
      ) : (
        <Tabs defaultValue="all" value={tab} onValueChange={setActiveTab}>
          <TabsList className="mt-5 flex flex-wrap">
            {tabs.map((tab) => (
              <TabsTrigger key={tab} value={tab}>
                {tab === "all"
                  ? "All"
                  : tab === "former"
                    ? "Former"
                    : tab === "missing"
                      ? `Missing details (${incomplete.length})`
                      : (statusLabel[tab] ?? tab)}
              </TabsTrigger>
            ))}
          </TabsList>

          {tabs.map((tab) => (
            <TabsContent key={tab} value={tab} className="mt-6">
              {tab === "former" && loadingFormer ? (
                <Loading />
              ) : tab === "former" && !formerEmployees?.length ? (
                <EmptyState
                  title="No former employees"
                  description="People appear here the day after their last day."
                  icon={<HiUsers />}
                />
              ) : tab === "missing" ? (
                <MissingDetailsTable data={incomplete} />
              ) : (
                <EmployeesTable data={dataByTab(tab)} />
              )}
            </TabsContent>
          ))}
        </Tabs>
      )}
    </section>
  );
};

export default Employees;
