"use client";

import { Skeleton } from "@/shared/ui/dashboard-card";
import useAxiosAuth from "@/shared/hooks/useAxiosAuth";
import { useQuery } from "@tanstack/react-query";
import { formatDate } from "date-fns";
import { useSession } from "next-auth/react";
import { Separator } from "@/shared/ui/separator";
import { formatSource } from "@/shared/utils/formatSource";
import { formatCurrencyRange } from "@/shared/utils/formatCurrency";

interface JobDetailItemProps {
  label: string;
  value: string | React.ReactNode;
}

const JobDetailItem = ({ label, value }: JobDetailItemProps) => (
  <div>
    <h3 className="text-sm text-ink-3 font-medium">{label}</h3>
    <p className="text-md font-medium capitalize">{value}</p>
    <Separator className="mt-3" />
  </div>
);

const JobPreview = ({ jobId }: { jobId: string }) => {
  const { data: session } = useSession();
  const axiosInstance = useAxiosAuth();

  const fetchJobDetails = async () => {
    const res = await axiosInstance.get(`/api/jobs/${jobId}`);
    return res.data.data;
  };

  const {
    data: job,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["jobPreview", jobId],
    queryFn: fetchJobDetails,
    enabled: !!jobId && Boolean(session?.backendTokens?.accessToken),
  });

  if (isLoading) return <Skeleton className="h-[420px] rounded-[20px]" />;
  if (isError) return <p>Failed to load job details</p>;

  return (
    <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-12">
      <section className="flex flex-col gap-5 rounded-[20px] border border-line-soft bg-white p-5 text-sm leading-relaxed text-ink-2 sm:p-6 xl:col-span-8">
        <div>
          <h3 className="mb-1 text-[15px] font-semibold text-ink">Description</h3>
          <p>{job?.description}</p>
        </div>

        <div>
          <h3 className="mb-1 text-[15px] font-semibold text-ink">Responsibilities</h3>
          <ul className="list-disc pl-5">
            {job?.responsibilities.map((r: string, idx: number) => (
              <li key={idx}>{r}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-1 text-[15px] font-semibold text-ink">Requirements</h3>
          <ul className="list-disc pl-5">
            {job?.requirements.map((r: string, idx: number) => (
              <li key={idx}>{r}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-1 text-[15px] font-semibold text-ink">Benefits</h3>
          <ul className="list-disc pl-5">
            {job?.benefits.map((r: string, idx: number) => (
              <li key={idx}>{r}</li>
            ))}
          </ul>
        </div>
      </section>
      <section className="flex flex-col gap-4 rounded-[20px] border border-line-soft bg-white p-5 sm:p-6 xl:col-span-4">
        <JobDetailItem
          label="Location"
          value={`${job?.city}, ${job?.state}, ${job?.country}`}
        />

        <JobDetailItem
          label="Type"
          value={`${job?.jobType}, ${
            job?.employmentType ? formatSource(job?.employmentType) : "N/A"
          }`}
        />

        <JobDetailItem
          label="Salary"
          value={`${formatCurrencyRange(
            job?.salaryRangeFrom,
            job?.currency,
          )} - ${formatCurrencyRange(job?.salaryRangeTo, job?.currency)}`}
        />

        <JobDetailItem
          label="Experience"
          value={`${job?.yearsOfExperience} years`}
        />

        <JobDetailItem
          label="Application Deadline"
          value={
            job?.deadlineDate
              ? formatDate(new Date(job?.deadlineDate), "PPP")
              : ""
          }
        />
      </section>

    </div>
  );
};

export default JobPreview;
