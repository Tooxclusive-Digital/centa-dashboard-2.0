import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import type { ApplicationDetails } from "@/types/application";

export default function ResumeScoreSection({
  score,
}: {
  score: ApplicationDetails["application"]["resumeScore"] | undefined;
}) {
  if (!score) {
    return (
      <DashboardCard title="Resume score">
        <EmptyNote>This resume hasn’t been scored.</EmptyNote>
      </DashboardCard>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <DashboardCard title="Resume score" description="AI assessment of this candidate’s resume">
        <p className="font-display text-[34px] font-semibold leading-none tracking-[-0.02em] text-ink">
          {score.score}
          <span className="text-lg text-ink-3"> / 100</span>
        </p>
      </DashboardCard>
      <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <DashboardCard title="Strengths">
          <ul className="flex list-inside list-disc flex-col gap-2 text-sm text-ink-2">
            {score.strengths.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </DashboardCard>
        <DashboardCard title="Weaknesses">
          <ul className="flex list-inside list-disc flex-col gap-2 text-sm text-ink-2">
            {score.weaknesses.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </DashboardCard>
      </div>
    </div>
  );
}
