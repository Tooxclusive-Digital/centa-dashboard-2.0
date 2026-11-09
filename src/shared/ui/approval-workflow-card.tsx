"use client";

import { useEffect, useState } from "react";

import { DashboardCard } from "@/shared/ui/dashboard-card";
import { SettingRow } from "@/shared/ui/setting-controls";
import { Switch } from "@/shared/ui/switch";

type Role = { label: string; value: string };

const withRole = (list: string[], role: string, on: boolean) =>
  on ? [...list, role] : list.filter((item) => item !== role);

/** Turn multi-level approval on and pick who signs off. Saves each change. */
export function ApprovalWorkflowCard({
  settings,
  approverRoles,
  fallbackRoles,
  save,
}: {
  settings: { multiLevelApproval?: boolean; approverChain?: string[]; fallbackRoles?: string[] };
  approverRoles: readonly Role[];
  fallbackRoles: readonly Role[];
  save: (key: "multi_level_approval" | "approver_chain" | "approval_fallback", value: boolean | string[], undo?: () => void) => unknown;
}) {
  const [enabled, setEnabled] = useState(false);
  const [chain, setChain] = useState<string[]>([]);
  const [fallback, setFallback] = useState<string[]>([]);

  useEffect(() => {
    setEnabled(Boolean(settings.multiLevelApproval));
    setChain(settings.approverChain ?? []);
    setFallback(settings.fallbackRoles ?? []);
  }, [settings]);

  const section = (
    title: string,
    hint: string,
    roles: readonly Role[],
    selected: string[],
    setSelected: (value: string[]) => void,
    key: "approver_chain" | "approval_fallback",
  ) => (
    <div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="mb-3 mt-0.5 text-[13px] text-ink-3">{hint}</p>
      {roles.map((role) => (
        <SettingRow key={role.value} label={role.label} htmlFor={`${key}-${role.value}`}>
          <Switch
            id={`${key}-${role.value}`}
            checked={selected.includes(role.value)}
            onCheckedChange={(checked) => {
              const updated = withRole(selected, role.value, checked);
              setSelected(updated);
              save(key, updated, () => setSelected(selected));
            }}
          />
        </SettingRow>
      ))}
    </div>
  );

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
          {section("Approvers", "Switch roles on in approval order.", approverRoles, chain, setChain, "approver_chain")}
          <div className="border-t border-[#EEF1F3] pt-5">
            {section(
              "Fallback approvers",
              "They can approve if the main approver is unavailable.",
              fallbackRoles,
              fallback,
              setFallback,
              "approval_fallback",
            )}
          </div>
        </>
      ) : null}
    </DashboardCard>
  );
}
