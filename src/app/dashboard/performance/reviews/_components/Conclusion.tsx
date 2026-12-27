"use client";

import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import * as React from "react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Button } from "@/shared/ui/button";
import {
  CentaAIButton,
  CentaAIMark,
  CentaAISuggestion,
  CentaAIUseButton,
} from "@/shared/ui/centa-ai";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import FormError from "@/shared/ui/form-error";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClockIcon,
  LockIcon,
  PencilIcon,
  type IconComponent,
} from "@/shared/ui/icons";
import { Label } from "@/shared/ui/label";
import RenderHtml from "@/shared/ui/render-html";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Slider } from "@/shared/ui/slider";

import { humanize, recommendationTone } from "../../_components/overview/types";
import {
  REVIEW_REFETCH_KEYS,
  hasText,
  type ConclusionStatus,
  type QuestionGroups,
  type ReviewConclusion,
} from "./detail/types";
import { Textarea } from "@/shared/ui/textarea";
import { focusRing } from "@/shared/ui/focus-ring";
import { useTaskGrading } from "./detail/use-task-grading";

type ConclusionPayload = {
  summary: string;
  strengths: string;
  areasForImprovement: string;
  finalScore: number;
  scoreAdjustmentReason?: string | null;
  promotionRecommendation: string;
};

type AiSuggestion = {
  strengths: string;
  areasForImprovement: string;
  fullAssessment: string;
  suggestedFinalScore?: number;
  suggestedPromotionRecommendation?: string;
};

const STATUS_BANNER: Record<
  ConclusionStatus,
  { title: string; className: string; icon: IconComponent }
> = {
  draft: {
    title: "Draft saved. Complete the review when it’s ready.",
    className: "bg-surface text-ink-2",
    icon: PencilIcon,
  },
  needs_changes: {
    title: "Changes were asked for. Complete the review when it’s ready.",
    className: "bg-warning-soft text-warning-ink",
    icon: AlertCircleIcon,
  },
  pending_hr: {
    title: "Sent to HR before reviews could be completed directly. It can be completed now.",
    className: "bg-primary-soft text-primary",
    icon: ClockIcon,
  },
  approved: {
    title: "Review complete. It can no longer be edited.",
    className: "bg-success-soft text-success-ink",
    icon: CheckCircleIcon,
  },
};

function ConclusionField({
  label,
  value,
  suggestion,
  editable,
  onChange,
}: {
  label: string;
  value: string;
  suggestion?: string;
  editable: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <h3 className="text-sm font-semibold text-ink">{label}</h3>
      {suggestion ? (
        <CentaAISuggestion
          action={
            editable ? (
              <CentaAIUseButton onClick={() => onChange(suggestion)}>Use this</CentaAIUseButton>
            ) : null
          }
        >
          <RenderHtml html={suggestion} className="my-0" />
        </CentaAISuggestion>
      ) : null}
      {editable ? (
        <RichTextEditor value={value} onChange={onChange} />
      ) : hasText(value) ? (
        <RenderHtml html={value} className="my-0" />
      ) : (
        <p className="text-sm text-ink-3">Nothing added yet.</p>
      )}
    </div>
  );
}

export default function ConclusionSection({
  assessmentId,
  saved,
  questions,
  employeeName,
  role,
  viewer,
  reviewerName,
}: {
  assessmentId: string;
  saved: ReviewConclusion | null;
  questions?: QuestionGroups;
  employeeName: string;
  role?: string;
  viewer: { isReviewer: boolean; isHr: boolean; isReviewee?: boolean };
  reviewerName?: string;
}) {
  const [form, setForm] = useState<ConclusionPayload>({
    summary: saved?.summary ?? "",
    strengths: saved?.strengths ?? "",
    areasForImprovement: saved?.areasForImprovement ?? "",
    finalScore: toScore(saved?.finalScore),
    scoreAdjustmentReason: saved?.scoreAdjustmentReason ?? "",
    promotionRecommendation: saved?.promotionRecommendation ?? "",
  });
  const setField = <K extends keyof ConclusionPayload>(
    field: K,
    value: ConclusionPayload[K],
  ) => setForm((prev) => ({ ...prev, [field]: value }));

  const { data: grading } = useTaskGrading(assessmentId);
  const suggested = grading?.enabled ? grading.suggestedScore : null;
  const lastSuggested = useRef<number | null>(saved?.suggestedScore ?? null);

  const status: ConclusionStatus = saved?.reviewStatus ?? "draft";
  // The reviewer writes and completes it. HR can only finish reviews left
  // waiting for them from before the HR step was dropped.
  const editable =
    status !== "approved" &&
    (viewer.isReviewer || (status === "pending_hr" && viewer.isHr));

  // The score follows the ratings until the reviewer moves it themselves.
  useEffect(() => {
    // A finished review never moves, even if HR changes the split later.
    if (!editable || suggested === null || suggested === lastSuggested.current) return;
    const untouched = saved?.finalScore == null || form.finalScore === lastSuggested.current;
    lastSuggested.current = suggested;
    if (untouched) setForm((prev) => ({ ...prev, finalScore: suggested }));
    // Only a new suggestion should move the score.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggested]);

  const [ai, setAi] = useState<AiSuggestion | null>(null);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingComplete, setConfirmingComplete] = useState(false);

  // Tracked here too, so saving twice in a row can't create the record twice.
  const exists = useRef(Boolean(saved));

  const aiKey = `ai_conclusion_${assessmentId}`;
  const complete =
    hasText(form.summary) &&
    hasText(form.strengths) &&
    hasText(form.areasForImprovement);
  const scoreDiffers = suggested !== null && form.finalScore !== suggested;
  const reasonMissing = scoreDiffers && !form.scoreAdjustmentReason?.trim();

  useEffect(() => {
    const stored = localStorage.getItem(aiKey);
    if (!stored) return;
    try {
      setAi(JSON.parse(stored));
    } catch {
      localStorage.removeItem(aiKey);
    }
  }, [aiKey]);

  const generateWithAI = async () => {
    setAiError(null);
    if (Object.keys(questions ?? {}).length === 0) {
      setAiError("Answer the review questions first, so Centa AI has something to work from.");
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/generate-conclusion", {
        method: "POST",
        body: JSON.stringify({ questions, employeeName, role }),
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) throw new Error(await res.text());
      const data: AiSuggestion = await res.json();
      localStorage.setItem(aiKey, JSON.stringify(data));
      setAi(data);
    } catch (error) {
      console.error("AI generation error:", error);
      setAiError("Centa AI couldn’t write a suggestion. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const endpoint = `/api/assessments/${assessmentId}/conclusion`;

  const createConclusion = useCreateMutation<ConclusionPayload>({
    endpoint,
    successMessage: "Draft saved",
    refetchKey: REVIEW_REFETCH_KEYS,
  });

  const updateConclusion = useUpdateMutation<ConclusionPayload>({
    endpoint,
    successMessage: "Changes saved",
    refetchKey: REVIEW_REFETCH_KEYS,
  });

  const completeReview = useCreateMutation<void>({
    endpoint: `${endpoint}/complete`,
    successMessage: "Review completed",
    refetchKey: REVIEW_REFETCH_KEYS,
  });

  const persist = async () => {
    setActionError(null);
    if (exists.current) return updateConclusion(form, setActionError);
    const created = await createConclusion(form, setActionError);
    if (created) exists.current = true;
    return created;
  };

  const save = async () => {
    setBusy(true);
    await persist();
    setBusy(false);
  };

  const finishReview = async () => {
    setBusy(true);
    // Stop here if the save failed, so it never completes on an older version.
    const stored = await persist();
    const done = stored ? await completeReview(undefined, setActionError) : undefined;
    setBusy(false);
    if (done) localStorage.removeItem(aiKey);
  };

  const banner = saved ? STATUS_BANNER[status] : null;
  const BannerIcon = banner?.icon;
  // Anyone viewing an open review can ask for a suggestion; only editors can use it in the fields.
  const showAi = status !== "approved";
  const recommendation = form.promotionRecommendation;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {banner && BannerIcon ? (
        <div className={cn("flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm", banner.className)}>
          <BannerIcon className="mt-px size-[18px] shrink-0" strokeWidth={2} />
          <div className="min-w-0">
            <p className="font-semibold">{banner.title}</p>
            {status === "needs_changes" && saved?.changesRequestNote ? (
              <p className="mt-1 break-words">{saved.changesRequestNote}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      <DashboardCard
        title="Conclusion"
        description="The final assessment of this review"
        action={
          showAi ? (
            <CentaAIButton
              onClick={generateWithAI}
              isLoading={generating}
              label={ai ? "Suggest again" : "Suggest with Centa AI"}
            />
          ) : undefined
        }
      >
        {aiError ? <FormError message={aiError} /> : null}
        {actionError ? <FormError message={actionError} /> : null}

        {showAi && ai?.fullAssessment ? (
          <CentaAISuggestion
            title="Centa AI’s overall assessment"
            action={
              editable ? (
                <CentaAIUseButton onClick={() => setField("summary", ai.fullAssessment)}>
                  Use as summary
                </CentaAIUseButton>
              ) : null
            }
          >
            <RenderHtml html={ai.fullAssessment} className="my-0" />
          </CentaAISuggestion>
        ) : null}

        <ConclusionField
          label="Final summary"
          value={form.summary}
          editable={editable}
          onChange={(value) => setField("summary", value)}
        />
        <ConclusionField
          label="Strengths"
          value={form.strengths}
          suggestion={showAi ? ai?.strengths : undefined}
          editable={editable}
          onChange={(value) => setField("strengths", value)}
        />
        <ConclusionField
          label="Areas for improvement"
          value={form.areasForImprovement}
          suggestion={showAi ? ai?.areasForImprovement : undefined}
          editable={editable}
          onChange={(value) => setField("areasForImprovement", value)}
        />

        <div className="grid grid-cols-1 gap-6 border-t border-line-faint pt-5 sm:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-semibold text-ink">Final score</span>
              <span className="font-display text-[26px] font-semibold leading-none tabular-nums text-ink">
                {form.finalScore}
                <span className="font-sans text-sm font-medium text-ink-3"> / 100</span>
              </span>
            </div>
            {editable ? (
              <Slider
                aria-label="Final score"
                min={0}
                max={100}
                step={1}
                value={[form.finalScore]}
                onValueChange={(value) => setField("finalScore", toScore(value[0]))}
              />
            ) : (
              // Read-only: a bar with no handle, so it doesn't look draggable.
              <div
                role="progressbar"
                aria-label="Final score"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={form.finalScore}
                className="h-3 w-full overflow-hidden rounded-full bg-primary/20"
              >
                <div className="h-full rounded-full bg-primary" style={{ width: `${form.finalScore}%` }} />
              </div>
            )}
            {suggested !== null && editable ? (
              <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-ink-2">
                Task ratings suggest <span className="font-semibold tabular-nums text-ink">{suggested}</span>
                {scoreDiffers ? (
                  <button
                    type="button"
                    onClick={() => setField("finalScore", suggested)}
                    className={cn("rounded font-semibold text-primary hover:underline", focusRing)}
                  >
                    Use this
                  </button>
                ) : null}
              </p>
            ) : null}
            {scoreDiffers && editable ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="score-reason" className="text-[13px] font-semibold text-ink">
                  Why is your score different?
                </Label>
                <Textarea
                  id="score-reason"
                  rows={2}
                  value={form.scoreAdjustmentReason ?? ""}
                  onChange={(event) => setField("scoreAdjustmentReason", event.target.value)}
                />
              </div>
            ) : null}
            {!editable && saved?.scoreAdjustmentReason ? (
              <p className="text-[13px] text-ink-2">
                {saved.suggestedScore != null ? `Adjusted from ${saved.suggestedScore}. ` : ""}
                {saved.scoreAdjustmentReason}
              </p>
            ) : null}
            {showAi && ai?.suggestedFinalScore !== undefined ? (
              <AiHint
                text={`Centa AI suggests ${ai.suggestedFinalScore}`}
                onUse={
                  editable
                    ? () => setField("finalScore", toScore(ai.suggestedFinalScore))
                    : undefined
                }
              />
            ) : null}
          </div>

          <div className="flex flex-col gap-3">
            <Label htmlFor="review-recommendation" className="text-sm font-semibold text-ink">
              Recommendation
            </Label>
            {editable ? (
              <Select
                value={recommendation}
                onValueChange={(value) => setField("promotionRecommendation", value)}
              >
                <SelectTrigger id="review-recommendation">
                  <SelectValue placeholder="Choose a recommendation" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="promote">Promote</SelectItem>
                  <SelectItem value="hold">Hold</SelectItem>
                  <SelectItem value="exit">Exit</SelectItem>
                </SelectContent>
              </Select>
            ) : recommendation ? (
              <span
                className={cn(
                  "w-fit rounded-full px-3 py-1.5 text-[13px] font-semibold",
                  recommendationTone(recommendation),
                )}
              >
                {humanize(recommendation)}
              </span>
            ) : (
              <p className="text-sm text-ink-3">Not chosen yet.</p>
            )}
            {showAi && ai?.suggestedPromotionRecommendation ? (
              <AiHint
                text={`Centa AI suggests ${humanize(ai.suggestedPromotionRecommendation)}`}
                onUse={
                  editable
                    ? () =>
                        setField(
                          "promotionRecommendation",
                          ai.suggestedPromotionRecommendation!.toLowerCase(),
                        )
                    : undefined
                }
              />
            ) : null}
          </div>
        </div>

        {editable ? (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line-faint pt-5">
            {!complete ? (
              <p className="mr-auto text-[13px] text-ink-3">
                Add a summary, strengths and areas for improvement to continue.
              </p>
            ) : reasonMissing ? (
              <p className="mr-auto text-[13px] text-ink-3">
                Say why your score differs from the suggested {suggested} to complete this.
              </p>
            ) : null}
            <Button variant="outline" onClick={save} disabled={busy || !complete}>
              Save draft
            </Button>
            <Button onClick={() => setConfirmingComplete(true)} disabled={busy || !complete || reasonMissing}>
              Complete review
            </Button>
          </div>
        ) : status !== "approved" ? (
          // Where the buttons would be, so it's seen by whoever went looking for them.
          <div className="flex items-center gap-2.5 border-t border-line-faint pt-5 text-[13px] text-ink-2">
            <LockIcon className="size-4 shrink-0 text-ink-3" />
            Only {reviewerName?.trim() || "the reviewer"} can edit and complete this review.
          </div>
        ) : null}
      </DashboardCard>

      {saved?.requireSignature && status === "approved" ? (
        <ReviewSignatures
          assessmentId={assessmentId}
          saved={saved}
          viewer={viewer}
          employeeName={employeeName}
          reviewerName={reviewerName}
        />
      ) : null}

      <ConfirmDialog
        open={confirmingComplete}
        onOpenChange={setConfirmingComplete}
        title="Complete this review?"
        description="It’s saved and locked. Nobody can edit the answers or the conclusion after this."
        confirmLabel="Complete review"
        destructive={false}
        onConfirm={finishReview}
      />
    </div>
  );
}

const signedOn = (at?: string | null) =>
  at
    ? `Signed ${new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`
    : "Not signed yet";

/** Who has signed the final report, and Sign for whoever still needs to. */
function ReviewSignatures({
  assessmentId,
  saved,
  viewer,
  employeeName,
  reviewerName,
}: {
  assessmentId: string;
  saved: ReviewConclusion;
  viewer: { isReviewer: boolean; isReviewee?: boolean };
  employeeName: string;
  reviewerName?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const sign = useCreateMutation({
    endpoint: `/api/assessments/${assessmentId}/conclusion/sign`,
    successMessage: "Review signed",
    refetchKey: REVIEW_REFETCH_KEYS,
  });
  const canSign =
    (viewer.isReviewer && !saved.reviewerSignedAt) ||
    (Boolean(viewer.isReviewee) && !saved.employeeSignedAt);

  return (
    <DashboardCard
      title="Signatures"
      description="The employee and the reviewer both sign the final report."
    >
      <dl className="flex flex-col divide-y divide-line-faint text-sm">
        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="font-medium text-ink">{employeeName || "Employee"}</dt>
          <dd className={saved.employeeSignedAt ? "text-success-ink" : "text-ink-3"}>
            {signedOn(saved.employeeSignedAt)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 py-2.5">
          <dt className="font-medium text-ink">{reviewerName?.trim() || "Reviewer"}</dt>
          <dd className={saved.reviewerSignedAt ? "text-success-ink" : "text-ink-3"}>
            {signedOn(saved.reviewerSignedAt)}
          </dd>
        </div>
      </dl>
      {error ? <FormError message={error} /> : null}
      {canSign ? (
        <div className="mt-4 flex justify-end">
          <Button onClick={() => sign(undefined, setError)}>Sign review</Button>
        </div>
      ) : null}
    </DashboardCard>
  );
}

/** A whole number from 0 to 100. The API and Centa AI can send strings like "75/100". */
function toScore(value: unknown) {
  const number = typeof value === "number" ? value : parseFloat(String(value ?? ""));
  return Number.isFinite(number) ? Math.min(100, Math.max(0, Math.round(number))) : 0;
}

/** One-line Centa AI hint under a control, with an optional "Use". */
function AiHint({ text, onUse }: { text: string; onUse?: () => void }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-[13px] text-ink-2">
      <CentaAIMark size="sm" />
      {text}
      {onUse ? <CentaAIUseButton onClick={onUse}>Use</CentaAIUseButton> : null}
    </p>
  );
}
