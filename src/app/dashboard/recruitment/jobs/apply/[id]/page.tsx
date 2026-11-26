"use client";

import { Skeleton } from "@/shared/ui/dashboard-card";
import BackButton from "@/shared/ui/back-button";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import {
  ApplicationForm,
  type ApplicationField,
  type ApplicationQuestion,
  type ApplicationValues,
} from "../../_components/ApplicationForm";
import { useSession } from "next-auth/react";
import { isAxiosError } from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";
import PageHeader from "@/shared/ui/page-header";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useRouter } from "next/navigation";
import { use, useState } from "react";

type ApplicationFormData = {
  fields: ApplicationField[];
  questions: ApplicationQuestion[];
};

export default function ApplyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: jobId } = use(params);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const axiosInstance = useAxiosAuth();
  const { data: session, status } = useSession();

  const submitApplication = useCreateMutation({
    endpoint: "api/applications/submit",
    successMessage: "Application submitted successfully",
    onSuccess: () => {
      setError(null);
      router.push(`/dashboard/recruitment/jobs/${jobId}`);
    },
  });

  const fetchForm = async (): Promise<ApplicationFormData | undefined> => {
    try {
      const res = await axiosInstance.get(
        `/api/jobs/${jobId}/application-form`,
      );
      return res.data.data;
    } catch (error) {
      if (isAxiosError(error) && error.response) {
        return { fields: [], questions: [] };
      }
    }
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ["application-form", jobId],
    queryFn: () => fetchForm(),
    enabled: Boolean(session?.backendTokens?.accessToken),
    refetchOnMount: true,
  });

  if (status === "loading" || isLoading) return <Skeleton className="h-[420px] rounded-[20px]" />;
  if (isError || !data) return <p>Error loading data</p>;

  function mapFormToDto({
    values,
    fields,
    questions,
    jobId,
    applicationSource,
    candidateSource,
  }: {
    values: ApplicationValues;
    fields: ApplicationField[];
    questions: ApplicationQuestion[];
    jobId: string;
    applicationSource: string;
    candidateSource: string;
  }) {
    const fieldResponses = fields.map((field) => {
      const rawValue = values[field.id];

      const value =
        field.fieldType === "file"
          ? ((rawValue as { base64?: string } | null | undefined)?.base64 ?? "") // send only base64
          : String(rawValue ?? "");

      return {
        label: field.label,
        fieldType: field.fieldType,
        value,
      };
    });

    const questionResponses = questions.map((q) => ({
      question: q.question,
      answer: String(values[q.id] ?? ""),
    }));

    return {
      jobId,
      applicationSource,
      candidateSource,
      fieldResponses,
      questionResponses,
    };
  }

  const handleApplicationSubmit = async (values: ApplicationValues) => {
    const dto = mapFormToDto({
      values,
      fields: data.fields,
      questions: data.questions,
      jobId,
      applicationSource: "career_page", // or dynamic
      candidateSource: "referral", // or dynamic
    });
    await submitApplication(dto, setError);
  };

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <BackButton href="/dashboard/recruitment/jobs" label="Back to jobs" className="mb-0" />
      <PageHeader
        title="Apply for Job"
        description="Fill out the application form to apply for this job."
      />

      <ApplicationForm
        data={data}
        onSubmit={handleApplicationSubmit}
        error={error}
      />
    </div>
  );
}
