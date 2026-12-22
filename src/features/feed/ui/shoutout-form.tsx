"use client";

import { useId, useState } from "react";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { useRulesGate } from "@/features/chat/ui/rules-dialog";
import { useCreateMutation } from "@/shared/hooks/useCreateMutation";
import { Button } from "@/shared/ui/button";
import { DashboardCard, Skeleton } from "@/shared/ui/dashboard-card";
import { EmployeeCombobox, employeeName, type EmployeeOption } from "@/shared/ui/employee-combobox";
import { PILL_ACTIVE, PILL_BASE, PILL_IDLE } from "@/shared/ui/filter-pills";
import { focusRing } from "@/shared/ui/focus-ring";
import { HeartIcon } from "@/shared/ui/icons";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";

import { FEED_REFETCH, useCanShoutout, useCompanyValues, useFeedSettings } from "../api";

export const SHOUTOUT_NOTE = "Everyone sees it in the feed, and it counts as praise in their feedback.";

const MAX_MESSAGE = 500;

export type ShoutoutRecipient = { id: string; name: string };

/** What a shoutout needs, and sending it. Shared by the dialog and the Home card. */
export function useShoutoutForm({
  recipient,
  onSent,
}: {
  /** Who it's for, when that's already decided. */
  recipient?: ShoutoutRecipient;
  onSent?: () => void;
}) {
  const [recipientId, setRecipientId] = useState<string | undefined>(recipient?.id);
  const [picked, setPicked] = useState<EmployeeOption | undefined>();
  const [valueId, setValueId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const rules = useRulesGate();

  const name = recipient?.name ?? (picked ? employeeName(picked) : "");
  const first = name.split(" ")[0] || "them";

  const send = useCreateMutation({
    endpoint: "/api/feed/shoutouts",
    successMessage: `Shoutout sent to ${first}`,
    refetchKey: FEED_REFETCH,
  });

  const reset = () => {
    setRecipientId(recipient?.id);
    setPicked(undefined);
    setValueId(null);
    setMessage("");
    setError(null);
  };

  const submit = () => {
    setError(null);
    if (!recipientId) return setError("Choose who it’s for.");
    if (!message.trim()) return setError("Say what you’re thanking them for.");
    void rules.ask(() => void post());
  };

  const post = async () => {
    setSaving(true);
    const saved = await send(
      { recipientId, message: message.trim(), ...(valueId ? { valueId } : {}) },
      (text) => setError(text),
    );
    setSaving(false);
    if (!saved) return;
    reset();
    onSent?.();
  };

  return {
    first,
    recipientId,
    setRecipientId,
    setPicked,
    valueId,
    setValueId,
    message,
    setMessage,
    error,
    saving,
    submit,
    /** Goes anywhere in the form: asks people to agree to the rules, once. */
    rulesDialog: rules.dialog,
  };
}

export type ShoutoutFormState = ReturnType<typeof useShoutoutForm>;

/** Pick a colleague; you can't thank yourself. */
export function ShoutoutRecipientField({
  form,
  id,
  placeholder,
}: {
  form: ShoutoutFormState;
  id: string;
  placeholder: string;
}) {
  const { data: session } = useSession();
  return (
    <EmployeeCombobox
      id={id}
      value={form.recipientId}
      onChange={form.setRecipientId}
      onSelectEmployee={form.setPicked}
      placeholder={placeholder}
      allowAddNew={false}
      excludeIds={session?.employeeId ? [session.employeeId] : undefined}
    />
  );
}

/** The company's values, to say which one they showed. Nothing if it has none. */
export function ShoutoutValuePills({
  form,
  labelledBy,
  className,
}: {
  form: ShoutoutFormState;
  labelledBy: string;
  className?: string;
}) {
  const { data: values = [] } = useCompanyValues();
  if (!values.length) return null;
  return (
    <div role="group" aria-labelledby={labelledBy} className={cn("flex flex-wrap gap-1.5", className)}>
      {values.map((value) => {
        const active = form.valueId === value.id;
        return (
          <button
            key={value.id}
            type="button"
            aria-pressed={active}
            title={value.description ?? undefined}
            onClick={() => form.setValueId(active ? null : value.id)}
            className={cn(PILL_BASE, active ? PILL_ACTIVE : PILL_IDLE, focusRing)}
          >
            {value.name}
          </button>
        );
      })}
    </div>
  );
}

export function ShoutoutMessageField({
  form,
  id,
  className,
  placeholder = "What did they do, and why did it matter?",
  autoFocus,
}: {
  form: ShoutoutFormState;
  id: string;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
}) {
  return (
    <Textarea
      id={id}
      value={form.message}
      onChange={(event) => form.setMessage(event.target.value)}
      maxLength={MAX_MESSAGE}
      className={cn("resize-none", className)}
      placeholder={placeholder}
      autoFocus={autoFocus}
    />
  );
}

export function ShoutoutMessageCount({ form }: { form: ShoutoutFormState }) {
  return (
    <span className="text-[12.5px] tabular-nums text-ink-3">
      {form.message.length}/{MAX_MESSAGE}
    </span>
  );
}

/**
 * The shoutout form right on the page, for the employee home. Short, so the
 * feed under it stays in view. Hidden when the company has shoutouts off.
 */
export function ShoutoutCard({ className }: { className?: string }) {
  const canShoutout = useCanShoutout();
  const { isPending } = useFeedSettings();
  const { data: values = [] } = useCompanyValues();
  const form = useShoutoutForm({});
  const id = useId();

  if (!canShoutout) return null;
  // Whether shoutouts are on isn't known yet: hold the space, don't flash the form.
  if (isPending) return <Skeleton className={cn("h-[290px] rounded-[20px]", className)} />;

  return (
    <DashboardCard title="Give a shoutout" description={SHOUTOUT_NOTE} className={cn("gap-4", className)}>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          form.submit();
        }}
      >
        <Label htmlFor={`${id}-recipient`} className="sr-only">
          Who’s it for?
        </Label>
        <ShoutoutRecipientField form={form} id={`${id}-recipient`} placeholder="Who’s it for?" />

        <Label htmlFor={`${id}-message`} className="sr-only">
          Message
        </Label>
        <ShoutoutMessageField form={form} id={`${id}-message`} className="h-[84px]" />

        {form.error ? (
          <p role="alert" className="text-sm text-danger-ink">
            {form.error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3">
          {values.length ? (
            <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-2">
              <span id={`${id}-value`} className="text-[13px] text-ink-2">
                Which value did they show? <span className="text-ink-3">(optional)</span>
              </span>
              <ShoutoutValuePills form={form} labelledBy={`${id}-value`} />
            </div>
          ) : null}
          <div className="ml-auto flex items-center gap-3 max-sm:w-full">
            {form.message ? <ShoutoutMessageCount form={form} /> : null}
            <Button type="submit" isLoading={form.saving} disabled={form.saving} className="max-sm:flex-1">
              <HeartIcon className="size-4" />
              Send shoutout
            </Button>
          </div>
        </div>
        {form.rulesDialog}
      </form>
    </DashboardCard>
  );
}
