"use client";

import { useState } from "react";
import PageHeader from "@/shared/ui/page-header";
import Loading from "@/shared/ui/loading";
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "@/lib/axios";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useSession } from "next-auth/react";
import CompetencyList from "./CompetencyList";
import QuestionList from "./QuestionList";
import CompetencyModal from "./CompetencyModal";
import QuestionModal from "./QuestionModal";
import { Button } from "@/shared/ui/button";
import { PlusIcon } from "@/shared/ui/icons";

export default function Competencies() {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [activeId, setActiveId] = useState<string>("all");

  const fetchCompetencies = async () => {
    try {
      const res = await axios.get("/api/performance-seed/competencies");
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) return [];
    }
  };

  const {
    data: competencies = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["competencies"],
    queryFn: fetchCompetencies,
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const active =
    activeId !== "all"
      ? competencies.find((c: { id: string }) => c.id === activeId)
      : undefined;

  const [adding, setAdding] = useState<"competency" | "question" | null>(null);

  if (isLoading) return <Loading />;
  if (isError) return <p>Error loading competencies</p>;

  return (
    <section>
      <PageHeader title="Competency Questions">
        <Button variant="outline" onClick={() => setAdding("competency")}>
          <PlusIcon />
          Add competency
        </Button>
        <Button onClick={() => setAdding("question")}>
          <PlusIcon />
          Add question
        </Button>
      </PageHeader>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <CompetencyList
          competencies={competencies}
          activeId={activeId}
          setActiveId={setActiveId}
        />
        <QuestionList
          competency={active}
          activeId={activeId}
          allCompetencies={competencies}
        />
      </div>

      <CompetencyModal open={adding === "competency"} setOpen={(open) => setAdding(open ? "competency" : null)} />
      <QuestionModal open={adding === "question"} setOpen={(open) => setAdding(open ? "question" : null)} />
    </section>
  );
}
