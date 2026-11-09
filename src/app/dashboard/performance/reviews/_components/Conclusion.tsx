"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";
import { CentaAISuggest } from "@/shared/ui/centa-ai-suggest";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import FormError from "@/shared/ui/form-error";
import {
  AlertCircleIcon,
  CheckCircleIcon,
  ClockIcon,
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

type ConclusionPayload = {
  summary: string;
  strengths: string;
  areasForImprovement: string;
  finalScore: number;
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
    title: "Draft saved. Submit it to HR when it’s ready.",
    className: "bg-surface text-ink-2",
    icon: PencilIcon,
  },
  needs_changes: {
    title: "HR asked for changes.",
    className: "bg-warning-soft text-warning-ink",
    icon: AlertCircleIcon,
  },
  pending_hr: {
    title: "With HR for review. The line manager can’t edit it for now.",
    className: "bg-primary-soft text-primary",
    icon: ClockIcon,
  },
  approved: {
    title: "Approved and locked.",
    className: "bg-success-soft text-success-ink",
    icon: CheckCircleIcon,
  },
};

function Suggestion({ html }: { html: string }) {
  return (
    <div className="rounded-xl bg-primary-soft p-3.5">
      <p className="text-[13px] font-semibold text-primary">Centa AI suggestion</p>
      <RenderHtml html={html} className="mb-0 bg-white" />
    </div>
  );
}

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
      {editable && suggestion ? <Suggestion html={suggestion} /> : null}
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
}: {
  assessmentId: string;
  saved: ReviewConclusion | null;
  questions?: QuestionGroups;
  employeeName: string;
  role?: string;
  viewer: { isReviewer: boolean; isHr: boolean };
}) {
  const router = useRouter();
  const [form, setForm] = useState<ConclusionPayload>({
    summary: saved?.summary ?? "",
    strengths: saved?.strengths ?? "",
    areasForImprovement: saved?.areasForImprovement ?? "",
    finalScore: saved?.finalScore ?? 0,
    promotionRecommendation: saved?.promotionRecommendation ?? "",
  });
  const setField = <K extends keyof ConclusionPayload>(
    field: K,
    value: ConclusionPayload[K],
  ) => setForm((prev) => ({ ...prev, [field]: value }));

  const [ai, setAi] = useState<AiSuggestion | null>(null);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);

  // Tracked here too, so saving twice in a row can't create the record twice.
  const exists = useRef(Boolean(saved));

  const aiKey = `ai_conclusion_${assessmentId}`;
  const status: ConclusionStatus = saved?.reviewStatus ?? "draft";
  const managerStage = status === "draft" || status === "needs_changes";
  const editable =
    status === "pending_hr" ? viewer.isHr : managerStage && viewer.isReviewer;
  const canSubmit = viewer.isReviewer && managerStage;
  const complete =
    hasText(form.summary) &&
    hasText(form.strengths) &&
    hasText(form.areasForImprovement);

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
    setGenerating(true);
    setAiError(null);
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

  const sendToHr = useCreateMutation<void>({
    endpoint: `${endpoint}/submit-to-hr`,
    successMessage: "Submitted to HR",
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

  const submitToHr = async () => {
    setBusy(true);
    // Stop here if the save failed, so HR never receives an older version.
    const stored = await persist();
    const sent = stored ? await sendToHr(undefined, setActionError) : undefined;
    setBusy(false);
    if (!sent) return;

    localStorage.removeItem(aiKey);
    router.push("/dashboard/performance/reviews");
  };

  const banner = saved ? STATUS_BANNER[status] : null;
  const BannerIcon = banner?.icon;
  const showAi = editable && Object.keys(questions ?? {}).length > 0;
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
            <Button
              type="button"
              variant="link"
              onClick={generateWithAI}
              disabled={generating}
              className="h-auto p-0"
            >
              <CentaAISuggest isLoading={generating} />
            </Button>
          ) : undefined
        }
      >
        {aiError ? <FormError message={aiError} /> : null}
        {actionError ? <FormError message={actionError} /> : null}

        {editable && ai?.fullAssessment ? <Suggestion html={ai.fullAssessment} /> : null}

        <ConclusionField
          label="Final summary"
          value={form.summary}
          editable={editable}
          onChange={(value) => setField("summary", value)}
        />
        <ConclusionField
          label="Strengths"
          value={form.strengths}
          suggestion={ai?.strengths}
          editable={editable}
          onChange={(value) => setField("strengths", value)}
        />
        <ConclusionField
          label="Areas for improvement"
          value={form.areasForImprovement}
          suggestion={ai?.areasForImprovement}
          editable={editable}
          onChange={(value) => setField("areasForImprovement", value)}
        />

        <div className="grid grid-cols-1 gap-6 border-t border-[#EEF1F3] pt-5 sm:grid-cols-2">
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
                min={0}
                max={100}
                step={1}
                value={[form.finalScore]}
                onValueChange={(value) => setField("finalScore", value[0])}
              />
            ) : null}
            {editable && ai?.suggestedFinalScore !== undefined ? (
              <p className="text-[13px] text-ink-3">
                Centa AI suggests {ai.suggestedFinalScore}
              </p>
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
            {editable && ai?.suggestedPromotionRecommendation ? (
              <p className="text-[13px] text-ink-3">
                Centa AI suggests {humanize(ai.suggestedPromotionRecommendation)}
              </p>
            ) : null}
          </div>
        </div>

        {editable ? (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EEF1F3] pt-5">
            {complete ? null : (
              <p className="mr-auto text-[13px] text-ink-3">
                Add a summary, strengths and areas for improvement to continue.
              </p>
            )}
            <Button variant="outline" onClick={save} disabled={busy || !complete}>
              {canSubmit ? "Save draft" : "Save changes"}
            </Button>
            {canSubmit ? (
              <Button onClick={() => setConfirmingSubmit(true)} disabled={busy || !complete}>
                Submit to HR
              </Button>
            ) : null}
          </div>
        ) : null}
      </DashboardCard>

      <AlertDialog open={confirmingSubmit} onOpenChange={setConfirmingSubmit}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit to HR?</AlertDialogTitle>
            <AlertDialogDescription>
              You won’t be able to edit this while HR reviews it. If HR asks for
              changes, you can edit it again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={submitToHr}>Yes, submit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
