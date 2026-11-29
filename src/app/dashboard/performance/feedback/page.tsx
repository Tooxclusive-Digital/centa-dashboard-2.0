"use client";

import { FaBuilding, FaListUl } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useEffect, useState } from "react";
import { Skeleton } from "@/shared/ui/skeleton";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/shared/ui/select";
import { Department } from "@/types/employees.type";
import { TbMessageCircle } from "react-icons/tb";
import FeedbackTypeDropdown from "./_components/FeedbackTypeDropdown";
import FeedbackList from "./_components/FeedbackList";
import { FeedbackRequestsCard } from "@/features/feedback/ui/feedback-requests-card";
import { FeedbackCategoryTabs, type FeedbackTab } from "./_components/feedback-category-tabs";

export default function FeedbackPage() {
  const [category, setCategory] = useState<FeedbackTab>("all");
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [debouncedEmployeeFilter, setDebouncedEmployeeFilter] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedEmployeeFilter(employeeFilter);
    }, 1000); // 400ms debounce delay

    return () => {
      clearTimeout(handler);
    };
  }, [employeeFilter]);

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

  const { data: feedbacks = [], isLoading } = useQuery({
    queryKey: [
      "feedbacks",
      category,
      debouncedEmployeeFilter,
      departmentFilter,
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== "all") params.append("type", category);
      if (debouncedEmployeeFilter.trim())
        params.append("employee", debouncedEmployeeFilter);
      if (departmentFilter !== "all")
        params.append("departmentId", departmentFilter);

      const res = await axios.get(`/api/feedback?${params.toString()}`);
      return res.data.data;
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const { data: settings, isLoading: isLoadingSettings } = useQuery({
    queryKey: ["feedback-settings"],
    queryFn: async () => {
      const res = await axios.get("/api/feedback/settings");
      return res.data.data;
    },
    enabled: !!session?.backendTokens?.accessToken,
  });

  const { data: counts, isLoading: isLoadingCounts } = useQuery({
    queryKey: ["feedback-counts"],
    queryFn: async () => {
      const res = await axios.get("/api/feedback/counts");
      return res.data.data;
    },
    enabled: !!session?.backendTokens?.accessToken,
  });

  if (isLoading || loadingDepartments || isLoadingSettings || isLoadingCounts)
    return <Loading />;
  if (errorDepartments) return <p>Error loading departments</p>;

  return (
    <section className="space-y-8">
      <PageHeader title="360° Feedback" icon={<TbMessageCircle />}>
        <div className="flex items-center space-x-2">
          <FeedbackTypeDropdown
            basePath="/dashboard/performance/feedback"
            settings={settings}
            userRole={session?.user?.role || "employee"}
          />
        </div>
      </PageHeader>

      <FeedbackRequestsCard />

      <div className="flex items-center gap-4 max-w-xl">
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
            <FaBuilding className="mr-2 w-4 h-4" />
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {departments.map((dept: Department) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <FeedbackCategoryTabs value={category} onChange={setCategory} counts={counts}>

        <div>
          {isLoading ? (
            <div className="space-y-2 mt-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <FeedbackList feedbacks={feedbacks} />
          )}
        </div>
      </FeedbackCategoryTabs>

    </section>
  );
}
