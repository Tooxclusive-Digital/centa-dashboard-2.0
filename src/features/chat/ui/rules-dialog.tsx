"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui/dialog";

import { chatKeys, useChatAction } from "../api";
import { type ChatRules, useChatRules } from "../safety";

const linkClass = "font-semibold text-primary hover:underline";

function RulesBody({ rules }: { rules: ChatRules["rules"] }) {
  return (
    <div className="flex flex-col gap-4 pt-2">
      <dl className="flex flex-col gap-3">
        {rules.map((rule) => (
          <div key={rule.title}>
            <dt className="text-sm font-semibold text-ink">{rule.title}</dt>
            <dd className="text-sm text-ink-2">{rule.text}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[13px] text-ink-3">
        These rules are part of the{" "}
        <a href="https://centahr.com/terms" target="_blank" rel="noopener noreferrer" className={linkClass}>
          terms
        </a>{" "}
        and{" "}
        <a href="https://centahr.com/privacy-policy" target="_blank" rel="noopener noreferrer" className={linkClass}>
          privacy policy
        </a>
        . Need help from CentaHR? Email{" "}
        <a href="mailto:support@centahr.com" className={linkClass}>
          support@centahr.com
        </a>
        .
      </p>
    </div>
  );
}

/** The rules, to read again at any time. */
export function ChatRulesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data } = useChatRules();
  return (
    <Dialog open={open && Boolean(data)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Chat rules</DialogTitle>
          <DialogDescription>They cover messages, comments and shoutouts.</DialogDescription>
        </DialogHeader>
        <RulesBody rules={data?.rules ?? []} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Asks people to agree to the rules once, before the first thing they post.
 * `ask(send)` runs `send` straight away if they already have, or after they
 * agree. Put `dialog` somewhere on the page.
 */
export function useRulesGate() {
  const qc = useQueryClient();
  const run = useChatAction();
  // Loaded with the page, so the first Send doesn't wait for it.
  const { data, reload } = useChatRules();
  const [asking, setAsking] = useState<ChatRules | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const waiting = useRef<(() => void) | null>(null);

  const load = useCallback(
    // If it fails, posting itself will say what's wrong.
    () => qc.fetchQuery({ queryKey: chatKeys.rules, queryFn: reload }).catch(() => null),
    [qc, reload],
  );

  const ask = async (post: () => void) => {
    const rules = data === undefined ? await load() : data;
    if (!rules || rules.acceptedAt) return post();
    waiting.current = post;
    setAsking(rules);
    setOpen(true);
  };

  const agree = async () => {
    if (!asking) return;
    setBusy(true);
    const accepted = await run<ChatRules>(
      (api) => api.post("/api/chat/rules/accept", { version: asking.version }),
      "Not saved",
    );
    if (!accepted) {
      // The rules may have changed while they were on screen.
      const latest = await load();
      if (latest) setAsking(latest);
      setBusy(false);
      return;
    }
    setBusy(false);
    qc.setQueryData(chatKeys.rules, accepted);
    setOpen(false);
    const post = waiting.current;
    waiting.current = null;
    post?.();
  };

  const dialog = (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Before you post</DialogTitle>
          <DialogDescription>
            Messages, comments and shoutouts at work follow a few rules. You only agree to them once.
          </DialogDescription>
        </DialogHeader>
        <RulesBody rules={asking?.rules ?? []} />
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Not now
          </Button>
          <Button onClick={agree} isLoading={busy}>
            I agree
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  return { ask, dialog };
}
