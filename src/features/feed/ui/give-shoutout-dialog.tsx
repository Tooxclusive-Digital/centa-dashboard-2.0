"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button, type ButtonProps } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import { EmployeeCombobox, employeeName, type EmployeeOption } from "@/shared/ui/employee-combobox";
import { PILL_ACTIVE, PILL_BASE, PILL_IDLE } from "@/shared/ui/filter-pills";
import { focusRing } from "@/shared/ui/focus-ring";
import { HeartIcon } from "@/shared/ui/icons";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";

import { FEED_REFETCH, useCanShoutout, useCompanyValues } from "../api";

const MAX_MESSAGE = 500;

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
  recipient?: { id: string; name: string };
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open ? <ShoutoutForm recipient={recipient} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ShoutoutForm({
  recipient,
  onClose,
}: {
  recipient?: { id: string; name: string };
  onClose: () => void;
}) {
  const { data: session } = useSession();
  const { data: values = [] } = useCompanyValues();
  const [recipientId, setRecipientId] = useState<string | undefined>(recipient?.id);
  const [picked, setPicked] = useState<EmployeeOption | undefined>();
  const [valueId, setValueId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const name = recipient?.name ?? (picked ? employeeName(picked) : "");
  const first = name.split(" ")[0] || "them";
  const myEmployeeId = session?.employeeId ?? undefined;

  const send = useCreateMutation({
    endpoint: "/api/feed/shoutouts",
    successMessage: `Shoutout sent to ${first}`,
    refetchKey: FEED_REFETCH,
  });

  const submit = async () => {
    setError(null);
    if (!recipientId) return setError("Choose who it’s for.");
    if (!message.trim()) return setError("Say what you’re thanking them for.");
    setSaving(true);
    const saved = await send(
      { recipientId, message: message.trim(), ...(valueId ? { valueId } : {}) },
      (text) => setError(text),
    );
    setSaving(false);
    if (saved) onClose();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{recipient ? `Give ${first} a shoutout` : "Give a shoutout"}</DialogTitle>
        <DialogDescription>Everyone sees it in the feed, and it counts as praise in their feedback.</DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4 pt-2">
        {recipient ? null : (
          <div className="flex flex-col gap-2">
            <Label htmlFor="shoutout-recipient">Who’s it for?</Label>
            <EmployeeCombobox
              id="shoutout-recipient"
              value={recipientId}
              onChange={setRecipientId}
              onSelectEmployee={setPicked}
              placeholder="Search for a colleague"
              allowAddNew={false}
              excludeIds={myEmployeeId ? [myEmployeeId] : undefined}
            />
          </div>
        )}

        {values.length ? (
          <div className="flex flex-col gap-2">
            <span id="shoutout-value" className="text-sm font-medium text-ink">
              Which value did they show? <span className="font-normal text-ink-3">(optional)</span>
            </span>
            <div role="group" aria-labelledby="shoutout-value" className="flex flex-wrap gap-1.5">
              {values.map((value) => {
                const active = valueId === value.id;
                return (
                  <button
                    key={value.id}
                    type="button"
                    aria-pressed={active}
                    title={value.description ?? undefined}
                    onClick={() => setValueId(active ? null : value.id)}
                    className={cn(PILL_BASE, active ? PILL_ACTIVE : PILL_IDLE, focusRing)}
                  >
                    {value.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="shoutout-message">Message</Label>
            <span className="text-[12.5px] tabular-nums text-ink-3">
              {message.length}/{MAX_MESSAGE}
            </span>
          </div>
          <Textarea
            id="shoutout-message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={MAX_MESSAGE}
            className="h-32 resize-none"
            placeholder="What did they do, and why did it matter?"
            autoFocus={Boolean(recipient)}
          />
        </div>
        {error ? <p className="text-sm text-danger-ink">{error}</p> : null}
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} isLoading={saving}>
          Send shoutout
        </Button>
      </DialogFooter>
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
  recipient?: { id: string; name: string };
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
