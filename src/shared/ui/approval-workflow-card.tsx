"use client";

import { useEffect, useState } from "react";

import { ApprovalStepsEditor, type ChainStep } from "@/shared/ui/approval-steps-editor";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

type Role = { label: string; value: string };

const withRole = (list: string[], role: string, on: boolean) =>
  on ? [...list, role] : list.filter((item) => item !== role);

/** Turn multi-level approval on and set who signs off, in order. Saves each change. */
export function ApprovalWorkflowCard({
  settings,
  fallbackRoles,
  sizeUnit,
  save,
}: {
  settings: { multiLevelApproval?: boolean; approverChain?: ChainStep[]; fallbackRoles?: string[] };
  fallbackRoles: readonly Role[];
  /** Lets later steps apply only above an amount. */
  sizeUnit?: "amount";
  save: (key: "multi_level_approval" | "approver_chain" | "approval_fallback", value: boolean | string[], undo?: () => void) => unknown;
}) {
  const [enabled, setEnabled] = useState(false);
  const [chain, setChain] = useState<ChainStep[]>([]);
  const [fallback, setFallback] = useState<string[]>([]);

  useEffect(() => {
    setEnabled(Boolean(settings.multiLevelApproval));
    const saved = settings.approverChain ?? [];
    setChain(saved.length ? saved : ["manager"]);
    setFallback(settings.fallbackRoles ?? []);
  }, [settings]);

  return (
    <DashboardCard
      title="Approval workflow"
      description="Require more than one approver."
      className="max-w-[840px]"
      action={
        <Switch
          aria-label="Multi-level approval"
          checked={enabled}
          onCheckedChange={(next) => {
            setEnabled(next);
            save("multi_level_approval", next, () => setEnabled(!next));
          }}
        />
      }
    >
      {enabled ? (
        <>
          <div>
            <p className="text-sm font-semibold text-ink">Approvers</p>
            <p className="mb-3 mt-0.5 text-[13px] text-ink-3">Each step decides in this order.</p>
            <ApprovalStepsEditor
              chain={chain}
              sizeUnit={sizeUnit}
              onChange={(next) => {
                const previous = chain;
                setChain(next);
                // Saved as JSON values; string[] only describes the older shape.
                save("approver_chain", next as string[], () => setChain(previous));
              }}
            />
          </div>
          <div className="border-t border-line-faint pt-5">
            <p className="text-sm font-semibold text-ink">Fallback approvers</p>
            <p className="mb-3 mt-0.5 text-[13px] text-ink-3">
              They can approve at any step, and their decision clears the remaining steps.
            </p>
            {fallbackRoles.map((role) => (
              <SettingRow key={role.value} label={role.label} htmlFor={`fallback-${role.value}`}>
                <Switch
                  id={`fallback-${role.value}`}
                  checked={fallback.includes(role.value)}
                  onCheckedChange={(checked) => {
                    const previous = fallback;
                    const updated = withRole(fallback, role.value, checked);
                    setFallback(updated);
                    save("approval_fallback", updated, () => setFallback(previous));
                  }}
                />
              </SettingRow>
            ))}
          </div>
        </>
      ) : null}
    </DashboardCard>
  );
}
