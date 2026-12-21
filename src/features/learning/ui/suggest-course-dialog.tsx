"use client";

import { useState } from "react";

import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";

import { useSuggestCourse } from "../api";

/** Tells Centa which course a company needs next. */
export function SuggestCourseDialog() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const suggest = useSuggestCourse();
  const text = message.trim();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Suggest a course</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form
          className="flex flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (text.length < 3) return;
            suggest.mutate(text, {
              onSuccess: () => {
                setMessage("");
                setOpen(false);
              },
            });
          }}
        >
          <DialogHeader>
            <DialogTitle>Suggest a course</DialogTitle>
            <DialogDescription>
              Tell us what your staff need to learn, and who it’s for. It goes to the Centa team.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="course-idea">What should it teach?</Label>
            <Textarea
              id="course-idea"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={1000}
              rows={5}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={text.length < 3} isLoading={suggest.isPending}>
              Send
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
