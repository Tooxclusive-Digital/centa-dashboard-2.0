/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { use, useEffect, useState } from "react";
import PageHeader from "@/shared/ui/page-header";
import { Button } from "@/shared/ui/button";
import { PlusIcon } from "@/shared/ui/icons";
import Loading from "@/shared/ui/loading";
import CompetencyList from "../../competency/_components/CompetencyList";
import AssignQuestionsModal from "../_components/AssignQuestionsModal";
import TemplateQuestionList from "../_components/TemplateQuestionList";
import BackButton from "@/shared/ui/back-button";
import { Competency } from "@/types/performance/question-competency.type";

/** A question as the template endpoint returns it, with its competency. */
type TemplateQuestion = Competency["questions"][number] & {
  competencyId: string;
  competencyName: string;
};

export default function Template({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const [activeId, setActiveId] = useState<string | null>("all");

  useEffect(() => {
    if (competencies.length > 0 && !activeId) {
      setActiveId("all");
    }
  }, [activeId]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["template-questions", id],
    queryFn: async () => {
      const res = await axios.get(`/api/templates/${id}`);
      return res.data.data;
    },
    enabled: Boolean(session?.backendTokens?.accessToken),
  });

  const competencies: Competency[] = data?.questions
    ? Object.values(
        data.questions.reduce((acc: Record<string, Competency>, q: TemplateQuestion) => {
          const id = q.competencyId;
          if (!acc[id]) {
            acc[id] = {
              id,
              name: q.competencyName,
              questions: [],
              isGlobal: false,
              companyId: null,
              description: "",
              isActive: true,
              createdAt: "",
            };
          }
          acc[id].questions.push(q);
          return acc;
        }, {}),
      )
    : [];

  const active = competencies.find((c) => c.id === activeId);

  const [assigning, setAssigning] = useState(false);

  if (isLoading) return <Loading />;
  if (isError) return <p>Error loading template questions</p>;

  return (
    <section>
      <BackButton
        href="/dashboard/performance/settings"
        label="Back to settings"
      />
      <PageHeader
        title="Template Questions"
        description={data?.name}
      >
        <Button onClick={() => setAssigning(true)}>
          <PlusIcon />
          Assign questions
        </Button>
      </PageHeader>
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <CompetencyList
          competencies={competencies}
          activeId={activeId}
          setActiveId={setActiveId}
          isDisabled={true}
        />
        <TemplateQuestionList
          templateId={id}
          questions={
            activeId === "all"
              ? competencies.flatMap((c) =>
                  c.questions.map((q) => ({
                    ...q,
                    competencyName: c.name,
                  })),
                )
              : (active?.questions.map((q) => ({
                  ...q,
                  competencyName: active.name,
                })) ?? [])
          }
        />

        <AssignQuestionsModal open={assigning} setOpen={setAssigning} templateId={id} />
      </div>
    </section>
  );
}
