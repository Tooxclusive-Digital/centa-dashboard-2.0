"use client";

import { useEffect, useMemo, useState } from "react";
import {
  FaListUl,
  FaBuilding,
  FaCommentDots,
} from "react-icons/fa";
import PageHeader from "@/shared/ui/page-header";
import { Input } from "@/shared/ui/input";
import { FilterPills } from "@/shared/ui/filter-pills";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/shared/ui/select";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import ReviewList from "../_components/ReviewList";
import ReviewFormModal from "../_components/ReviewFormModal";
import { Review } from "@/types/performance/review.type";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useQuery } from "@tanstack/react-query";
import Loading from "@/shared/ui/loading";
import { useParams, useRouter } from "next/navigation";

export default function ReviewsByCyclePage() {
  const params = useParams<{ cycleId: string }>();
  const cycleId = params?.cycleId;

  const router = useRouter();
  const { data: session } = useSession();
  const axios = useAxiosAuth();

  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [open, setOpen] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 700);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch departments + cycles (to populate selects and allow navigation)
  const {
    data,
    isLoading: isLoadingMeta,
    isError,
  } = useQuery({
    queryKey: ["departments-and-cycles"],
    queryFn: async () => {
      const [departmentsRes, cyclesRes] = await Promise.all([
        axios.get("/api/department"),
        axios.get("/api/performance-cycle"),
      ]);

      return {
        departments: departmentsRes.data.data,
        cycles: cyclesRes.data.data,
      };
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const cycleName = useMemo(() => {
    if (!data?.cycles?.length) return "Cycle";
    return data.cycles.find((c: { id: string; name?: string }) => c.id === cycleId)?.name ?? "Cycle";
  }, [data?.cycles, cycleId]);

  // Reviews (cycle-scoped)
  const { data: reviews = [], isLoading: isLoadingReviews } = useQuery({
    queryKey: ["reviews", cycleId, status, debouncedSearch, department],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("cycleId", cycleId); // ✅ required (cycle-scoped)
      if (status !== "all") params.append("status", status);
      if (debouncedSearch.trim()) params.append("search", debouncedSearch);
      if (department !== "all") params.append("departmentId", department);

      const res = await axios.get(
        `/api/performance-assessments/dashboard?${params.toString()}`,
      );
      return res.data.data;
    },
    enabled: !!session?.backendTokens?.accessToken && !!cycleId,
  });

  // Counts (cycle-scoped)
  const { data: counts, isLoading: isLoadingCounts } = useQuery({
    queryKey: ["reviews-counts", cycleId, department],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("cycleId", cycleId); // ✅ required
      if (department !== "all") params.append("departmentId", department);

      const res = await axios.get(
        `/api/performance-assessments/counts?${params.toString()}`,
      );
      return res.data.data;
    },
    enabled: !!session?.backendTokens?.accessToken && !!cycleId,
  });

  if (isLoadingMeta || isLoadingReviews || isLoadingCounts) return <Loading />;

  if (isError) {
    return (
      <div className="p-6">
        <p className="text-danger">Failed to load data. Please try again.</p>
      </div>
    );
  }

  return (
    <section className="space-y-10">
      <PageHeader title={`Appraisal — ${cycleName}`} icon={<FaCommentDots size={25} />}>
        <Button onClick={() => setOpen(true)}>
          <FaListUl className="mr-2 w-4 h-4" />
          New Review
        </Button>
      </PageHeader>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <Input
          placeholder="Search employee"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-80"
          leftIcon={<FaListUl />}
        />

        <Select value={department} onValueChange={setDepartment}>
          <SelectTrigger className="w-72">
            <FaBuilding className="mr-2 w-4 h-4" />
            <SelectValue placeholder="All Departments" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {data?.departments?.map((d: { id: string; name: string }) => (
              <SelectItem key={d.id} value={d.id}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Cycle switcher (navigates to another [cycleId]) */}
        <Select
          value={cycleId}
          onValueChange={(val) =>
            router.push(`/dashboard/performance/reviews/${val}`)
          }
        >
          <SelectTrigger className="w-72">
            <SelectValue placeholder="Select Cycle" />
          </SelectTrigger>
          <SelectContent>
            {data?.cycles?.map((c: { id: string; name: string }) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="mt-4 flex flex-col gap-4">
        <FilterPills
          value={status}
          onChange={setStatus}
          label="Show"
          options={[
            { value: "all", label: "All", count: counts?.all ?? undefined },
            { value: "not_started", label: "Not started", count: counts?.not_started ?? undefined },
            { value: "in_progress", label: "In progress", count: counts?.in_progress ?? undefined },
            { value: "submitted", label: "Submitted", count: counts?.submitted ?? undefined },
          ]}
        />

        <div>
          {isLoadingReviews ? (
            <div className="space-y-2 mt-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <ReviewList filteredReviews={reviews as Review[]} />
          )}
        </div>
      </div>

      <ReviewFormModal open={open} setOpen={setOpen} />
    </section>
  );
}
