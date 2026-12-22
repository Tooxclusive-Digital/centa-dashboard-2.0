"use client";

import { useId, useState } from "react";

import { Button, type ButtonProps } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { HeartIcon } from "@/shared/ui/icons";
import { Label } from "@/shared/ui/label";

import { useCanShoutout, useCompanyValues } from "../api";
import {
  SHOUTOUT_NOTE,
  ShoutoutMessageCount,
  ShoutoutMessageField,
  ShoutoutRecipientField,
  ShoutoutValuePills,
  useShoutoutForm,
  type ShoutoutRecipient,
} from "./shoutout-form";

/**
 * Thank a colleague in front of everyone. It goes to the feed, and counts
 * as praise in their feedback. Mounted on each open, so it starts empty.
 */
export function GiveShoutoutDialog({
  open,
  onOpenChange,
  recipient,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Who it's for, when opened from their profile. */
  recipient?: ShoutoutRecipient;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open ? <ShoutoutDialogForm recipient={recipient} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ShoutoutDialogForm({ recipient, onClose }: { recipient?: ShoutoutRecipient; onClose: () => void }) {
  const form = useShoutoutForm({ recipient, onSent: onClose });
  const { data: values = [] } = useCompanyValues();
  const id = useId();

  return (
    <>
      <DialogHeader>
        <DialogTitle>{recipient ? `Give ${form.first} a shoutout` : "Give a shoutout"}</DialogTitle>
        <DialogDescription>{SHOUTOUT_NOTE}</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        {recipient ? null : (
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-recipient`}>Who’s it for?</Label>
            <ShoutoutRecipientField form={form} id={`${id}-recipient`} placeholder="Search for a colleague" />
          </div>
        )}

        {values.length ? (
          <div className="flex flex-col gap-2">
            <span id={`${id}-value`} className="text-sm font-medium text-ink">
              Which value did they show? <span className="font-normal text-ink-3">(optional)</span>
            </span>
            <ShoutoutValuePills form={form} labelledBy={`${id}-value`} />
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor={`${id}-message`}>Message</Label>
            <ShoutoutMessageCount form={form} />
          </div>
          <ShoutoutMessageField form={form} id={`${id}-message`} className="h-32" autoFocus={Boolean(recipient)} />
        </div>
        {form.error ? <p className="text-sm text-danger-ink">{form.error}</p> : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={form.submit} isLoading={form.saving}>
          Send shoutout
        </Button>
      </DialogFooter>
      {form.rulesDialog}
    </>
  );
}

/** "Give a shoutout", with its dialog. Hidden when the company has them off. */
export function GiveShoutoutButton({
  recipient,
  label = "Give a shoutout",
  variant = "outline",
  size,
  className,
}: {
  recipient?: ShoutoutRecipient;
  label?: string;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}) {
  const canShoutout = useCanShoutout();
  const [open, setOpen] = useState(false);
  if (!canShoutout) return null;
  return (
    <>
      <Button variant={variant} size={size} className={className} onClick={() => setOpen(true)}>
        <HeartIcon className="size-4" />
        {label}
      </Button>
      <GiveShoutoutDialog open={open} onOpenChange={setOpen} recipient={recipient} />
    </>
  );
}
