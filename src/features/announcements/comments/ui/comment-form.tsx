"use client";

import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";

import { useCreateComment } from "../hooks/use-create-comment";

export default function CommentForm({ announcementId }: { announcementId: string }) {
  const { comment, setComment, isSubmitting, submit, canSubmit } = useCreateComment(announcementId);

  return (
    <div className="flex flex-col gap-3">
      <Textarea
        aria-label="Write a comment"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Write a comment"
        className="h-24 resize-none"
      />
      <div className="flex justify-end">
        <Button isLoading={isSubmitting} disabled={!canSubmit} onClick={submit} type="button">
          Post comment
        </Button>
      </div>
    </div>
  );
}
