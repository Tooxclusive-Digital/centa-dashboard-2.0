"use client";

import { Button } from "@/shared/ui/button";

import { useAnswerPrompt, type SalesCentaPrompt } from "../api";

const nameOf = (p: SalesCentaPrompt) =>
  [p.firstName, p.lastName].filter(Boolean).join(" ") || "Someone";

/** The server words each question; these cover an older one without words. */
function question(p: SalesCentaPrompt) {
  if (p.reason) return p.reason;
  const name = nameOf(p);
  if (p.kind === "leave")
    return `${name} has left. Switch off their SalesCenta access?`;
  if (p.kind === "store")
    return `${name} moved office. Move their store access in SalesCenta?`;
  return `${name} has a new job. Change their role in SalesCenta?`;
}

const ANSWERS: Record<SalesCentaPrompt["kind"], { yes: string; no: string }> = {
  role: { yes: "Yes, change it", no: "No" },
  store: { yes: "Yes, move it", no: "No" },
  leave: { yes: "Switch off", no: "Keep access" },
};

/**
 * One-tap questions from a new job, a move or a leaver CentaHR couldn't be
 * sure about: "Ada is now Store Supervisor. Make her Run the store in
 * SalesCenta too?"
 */
export function PromptList({
  prompts,
  canAnswer,
}: {
  prompts: SalesCentaPrompt[];
  canAnswer: boolean;
}) {
  const answer = useAnswerPrompt();
  return (
    <ul className="flex flex-col divide-y divide-line-faint">
      {prompts.map((prompt) => {
        const busy = answer.isPending && answer.variables?.id === prompt.id;
        const labels = ANSWERS[prompt.kind] ?? ANSWERS.role;
        return (
          <li
            key={prompt.id}
            className="flex flex-col gap-2.5 py-3 first:pt-0 last:pb-0"
          >
            <p className="text-sm text-ink">{question(prompt)}</p>
            {canAnswer ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={answer.isPending}
                  isLoading={busy && answer.variables?.accept === true}
                  onClick={() => answer.mutate({ id: prompt.id, accept: true })}
                >
                  {labels.yes}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={answer.isPending}
                  isLoading={busy && answer.variables?.accept === false}
                  onClick={() =>
                    answer.mutate({ id: prompt.id, accept: false })
                  }
                >
                  {labels.no}
                </Button>
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
