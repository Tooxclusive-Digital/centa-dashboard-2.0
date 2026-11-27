"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { Input } from "@/shared/ui/input";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import type { Candidate } from "@/types/candidate";

import { CandidateCard } from "./_components/CandidateCard";

const PAGE_SIZE = 12;

export default function CandidateList() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [offset, setOffset] = useState(0);
  const [sort, setSort] = useState("name:asc");

  // Wait for a pause in typing so each keystroke isn't a request.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setOffset(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const [sortBy, sortDirection] = sort.split(":");
  const { data: candidates, isPending, refetch } = useQuery<Candidate[]>({
    queryKey: ["candidates", { query, offset, sort }],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await axios.get("/api/candidates", {
        params: { search: query, limit: PAGE_SIZE, offset, sortBy, sortDirection },
      });
      return res.data;
    },
  });

  return (
    <>
      <PageHeader title="Talent pool" />

      <div className="flex flex-col gap-4">
        {/* Search and sort sit above the cards, like every table's toolbar. */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          <Input
            aria-label="Search candidates"
            placeholder="Search candidates"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full sm:w-72"
          />
          <Select
            value={sort}
            onValueChange={(value) => {
              setSort(value);
              setOffset(0);
            }}
          >
            <SelectTrigger className="w-full sm:w-[170px]" aria-label="Sort candidates">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name:asc">Name, A to Z</SelectItem>
              <SelectItem value="name:desc">Name, Z to A</SelectItem>
              <SelectItem value="createdAt:desc">Newest first</SelectItem>
              <SelectItem value="createdAt:asc">Oldest first</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isPending ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-[170px] rounded-[20px]" />
            ))}
          </div>
        ) : !candidates ? (
          <LoadError message="Candidates didn’t load." onRetry={() => refetch()} />
        ) : candidates.length === 0 && offset === 0 ? (
          <DashboardCard title={query ? "No matches" : "No candidates yet"}>
            <EmptyNote>{query ? "No candidates match that search." : "Applicants will show up here."}</EmptyNote>
          </DashboardCard>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
              {candidates.map((candidate) => (
                <CandidateCard key={candidate.id} candidate={candidate} />
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={candidates.length < PAGE_SIZE}
                onClick={() => setOffset(offset + PAGE_SIZE)}
              >
                Next
              </Button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
