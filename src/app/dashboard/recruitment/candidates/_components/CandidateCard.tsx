import { Avatars } from "@/shared/ui/avatars";
import type { Candidate } from "@/types/candidate";

export function CandidateCard({ candidate }: { candidate: Candidate }) {
  const skills = candidate.skills ?? [];
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-[20px] border border-line-soft bg-white p-5">
      <div className="flex items-center gap-3">
        <Avatars name={candidate.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold capitalize text-ink">{candidate.name}</p>
          <p className="truncate text-[13px] text-ink-3">{candidate.email}</p>
        </div>
        {candidate.resumeUrl ? (
          <a
            href={candidate.resumeUrl}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 text-[13px] font-medium text-primary"
          >
            Resume
          </a>
        ) : null}
      </div>
      {candidate.phone ? <p className="text-sm text-ink-2">{candidate.phone}</p> : null}
      {skills.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {skills.map((skill) => (
            <li key={skill} className="rounded-full bg-[#F1F3F5] px-2.5 py-0.5 text-[12.5px] text-ink-2">
              {skill}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-3">No skills listed</p>
      )}
    </article>
  );
}
