"use client";

import { useState } from "react";

import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { PencilIcon } from "@/shared/ui/icons";
import RenderHtml from "@/shared/ui/render-html";
import { RichTextEditor } from "@/shared/ui/rich-text-editor";

import { hasText } from "./detail/types";

type CommentFormProps = {
  name: string; // e.g., "questionnaireComment"
  comment?: string; // Optional initial comment
  assessmentId: string;
  readOnly?: boolean;
};

export default function CommentForm({
  name,
  assessmentId,
  comment = "",
  readOnly = false,
}: CommentFormProps) {
  const [value, setValue] = useState(comment);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditing, setIsEditing] = useState(!comment);

  const submitComment = useCreateMutation({
    endpoint: `/api/performance-assessments/${assessmentId}/submit`,
    successMessage: "Comment saved",
    refetchKey: "assessment",
  });

  if (readOnly && !comment) return null;

  const handleSubmit = async () => {
    setIsSubmitting(true);
    const saved = await submitComment({ [name]: value });
    setIsSubmitting(false);
    if (saved) setIsEditing(false);
  };

  if (readOnly || !isEditing) {
    return (
      <DashboardCard
        title="Reviewer’s comment"
        action={
          readOnly ? undefined : (
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              <PencilIcon />
              Edit
            </Button>
          )
        }
      >
        <RenderHtml html={value} className="my-0" />
      </DashboardCard>
    );
  }

  return (
    <DashboardCard
      title="Reviewer’s comment"
      description="Sum up this section in your own words"
    >
      <RichTextEditor value={value} onChange={setValue} placeholder="Write a comment…" />
      <div className="flex justify-end gap-2">
        {comment ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setValue(comment);
              setIsEditing(false);
            }}
          >
            Cancel
          </Button>
        ) : null}
        <Button size="sm" onClick={handleSubmit} disabled={isSubmitting || !hasText(value)}>
          Save comment
        </Button>
      </div>
    </DashboardCard>
  );
}
