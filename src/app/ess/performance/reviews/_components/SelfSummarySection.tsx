"use client";

import { useEffect, useState } from "react";

import { hasText } from "@/app/dashboard/performance/reviews/_components/detail/types";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { PencilIcon } from "@/shared/ui/icons";
import RenderHtml from "@/shared/ui/render-html";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";

export default function SelfSummarySection({
  assessmentId,
  initialSummary = "",
  disabled,
}: {
  assessmentId: string;
  initialSummary?: string;
  disabled?: boolean;
}) {
  const [summary, setSummary] = useState(initialSummary);
  const [isEditing, setIsEditing] = useState(!initialSummary);
  const [saving, setSaving] = useState(false);

  useEffect(() => setSummary(initialSummary), [initialSummary]);

  const upsert = useCreateMutation<{ summary: string }>({
    endpoint: `/api/performance-assessments/self/${assessmentId}/summary`,
    successMessage: "Summary saved",
    refetchKey: "assessment",
  });

  const save = async () => {
    setSaving(true);
    const saved = await upsert({ summary });
    setSaving(false);
    if (saved) setIsEditing(false);
  };

  const editing = isEditing && !disabled;

  return (
    <DashboardCard
      title="Your summary"
      description="Your impact this cycle: wins, challenges, what you learned and what’s next"
      action={
        !disabled && initialSummary && !isEditing ? (
          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
            <PencilIcon />
            Edit
          </Button>
        ) : undefined
      }
    >
      {editing ? (
        <>
          <RichTextEditor value={summary} onChange={setSummary} />
          <div className="flex justify-end">
            <Button size="sm" onClick={save} disabled={saving || !hasText(summary)}>
              Save summary
            </Button>
          </div>
        </>
      ) : summary ? (
        <RenderHtml html={summary} className="my-0" />
      ) : (
        <EmptyNote>No summary added.</EmptyNote>
      )}
    </DashboardCard>
  );
}
