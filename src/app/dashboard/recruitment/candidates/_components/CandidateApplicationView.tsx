import { format, isValid } from "date-fns";
import Link from "next/link";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { UploadIcon } from "@/shared/ui/icons";
import type { ApplicationDetails } from "@/types/application";

type Value = string | number | null | undefined;

function Rows({ rows }: { rows: [string, Value][] }) {
  const filled = rows.filter(([, value]) => value);
  if (!filled.length) return <EmptyNote>Nothing provided.</EmptyNote>;
  return (
    <dl>
      {filled.map(([label, value]) => (
        <DetailRow key={label} label={label}>
          {value}
        </DetailRow>
      ))}
    </dl>
  );
}

function day(value: Value) {
  if (!value) return undefined;
  const date = new Date(value);
  return isValid(date) ? format(date, "d MMM yyyy") : String(value);
}

export function CandidateApplicationView({ data }: { data: ApplicationDetails }) {
  const { application, candidate, fieldResponses, questionResponses } = data;
  const field = (label: string) =>
    fieldResponses.find((item) => item.label.toLowerCase() === label.toLowerCase())?.value;

  const start = day(field("Start Date"));
  const end = day(field("End Date"));

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <DashboardCard
        title={candidate.fullName}
        description={candidate.email}
        action={
          candidate.resumeUrl ? (
            <Button variant="outline" asChild>
              <Link href={candidate.resumeUrl} target="_blank">
                <UploadIcon className="rotate-180" />
                Resume
              </Link>
            </Button>
          ) : undefined
        }
      >
        <Rows
          rows={[
            ["Phone", candidate.phone],
            ["Source", candidate.source],
            ["Status", application.status],
            ["Applied", day(application.appliedAt)],
          ]}
        />
      </DashboardCard>

      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <DashboardCard title="Education">
          <Rows
            rows={[
              ["Institution", field("Institution Name")],
              ["Course", field("Course of Study")],
              ["Qualification", field("Qualification")],
              ["Graduation", field("Year of Graduation")],
            ]}
          />
        </DashboardCard>
        <DashboardCard title="Experience">
          <Rows
            rows={[
              ["Company", field("Company Name")],
              ["Job title", field("Job Title")],
              ["Description", field("Job Description")],
              ["Dates", start && end ? `${start} – ${end}` : undefined],
            ]}
          />
        </DashboardCard>
      </div>

      {field("Skills") ? (
        <DashboardCard title="Skills">
          <p className="text-sm text-ink-2">{field("Skills")}</p>
        </DashboardCard>
      ) : null}

      {questionResponses.length ? (
        <DashboardCard title="Additional questions">
          <ul className="flex flex-col gap-4">
            {questionResponses.map((item) => (
              <li key={item.question}>
                <p className="text-sm font-medium text-ink">{item.question}</p>
                <p className="mt-0.5 text-sm text-ink-2">{item.answer}</p>
              </li>
            ))}
          </ul>
        </DashboardCard>
      ) : null}
    </div>
  );
}
