"use client";

import { FaListUl, FaPlusCircle } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useState } from "react";
import { Skeleton } from "@/shared/ui/skeleton";
import GoalList from "./_components/GoalList";
import { TaskStatusTabs } from "./_components/task-status-tabs";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import GoalModal from "./_components/GoalFormModal";
import Loading from "@/shared/ui/loading";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/shared/ui/select";
import { Goal } from "@/types/performance/goals.type";
import { Department } from "@/types/employees.type";
import { TbTarget } from "react-icons/tb";
import { FaBuilding } from "react-icons/fa6";

export default function GoalsPage() {
  const [status, setStatus] = useState("published");
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [open, setOpen] = useState(false);

  const { data: goals = [], isLoading } = useQuery({
    queryKey: ["goals", status],
    queryFn: async () => {
      const res = await axios.get(`/api/performance-goals?status=${status}`);
      return res.data.data;
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const { data: counts = {}, isLoading: loadingCounts } = useQuery({
    queryKey: ["goals-counts", status],
    queryFn: async () => {
      const res = await axios.get(`/api/performance-goals/status-counts`);
      return res.data.data;
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const {
    data: departments = [],
    isLoading: loadingDepartments,
    isError: errorDepartments,
  } = useQuery({
    queryKey: ["departments"],
    queryFn: async () => {
      const res = await axios.get(`/api/department`);
      return res.data.data;
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const [employeeFilter, setEmployeeFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  const filteredGoals = goals.filter((goal: Goal) => {
    const matchEmployee = employeeFilter
      ? goal.employee.toLowerCase().includes(employeeFilter.toLowerCase())
      : true;

    const matchDepartment =
      departmentFilter !== "all"
        ? goal.departmentName === departmentFilter
        : true;

    return matchEmployee && matchDepartment;
  });

  const showFiltered =
    employeeFilter.trim() !== "" || departmentFilter !== "all";

  if (status === "loading" || isLoading || loadingDepartments || loadingCounts)
    return <Loading />;
  if (errorDepartments) return <p>Error loading data</p>;

  return (
    <section className="space-y-8">
      <PageHeader
        title="Tasks"
        description="Manage your performance tasks effectively."
        icon={<TbTarget />}
      >
        <Button onClick={() => setOpen(true)}>
          <FaPlusCircle className="w-4 h-4 mr-2" /> Create Task
        </Button>
      </PageHeader>

      <div className="flex items-center max-w-xl gap-4">
        <Input
          placeholder="Search employee"
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="w-64"
          leftIcon={<FaListUl />}
        />

        <Select
          value={departmentFilter}
          onValueChange={(value) => setDepartmentFilter(value)}
        >
          <SelectTrigger className="w-96">
            <FaBuilding className="w-4 h-4 mr-2" />
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((dept: Department) => (
              <SelectItem key={dept.id} value={dept.name}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <TaskStatusTabs value={status} onChange={setStatus} counts={counts}>

        {/* TabsContent is technically not required here since we’re filtering inline */}
        <div>
          {isLoading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="w-full h-10" />
              <Skeleton className="w-full h-10" />
              <Skeleton className="w-full h-10" />
            </div>
          ) : (
            <GoalList goals={showFiltered ? filteredGoals : goals} />
          )}
        </div>
      </TaskStatusTabs>
      <GoalModal open={open} setOpen={setOpen} />
    </section>
  );
}
