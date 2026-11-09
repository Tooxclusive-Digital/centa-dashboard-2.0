"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";
import { Avatars } from "@/shared/ui/avatars";
import { Button } from "@/shared/ui/button";
import { EmployeeCombobox } from "@/shared/ui/employee-combobox";
import { focusRing } from "@/shared/ui/focus-ring";
import FormError from "@/shared/ui/form-error";
import { BuildingIcon, CloseIcon, MailIcon, TargetIcon } from "@/shared/ui/icons";

import { branchIds } from "../model/build-org";
import type { OrgNode } from "../types/org-chart.type";

function PersonRow({ node, color, onClick }: { node: OrgNode; color?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn("flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-[#F2F6F7]", focusRing)}
    >
      <Avatars name={node.name} src={node.avatar ?? undefined} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold capitalize text-ink">{node.name}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-3">
          <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: color ?? "#C4CCD3" }} />
          <span className="truncate">{node.title || "No job title"}</span>
        </span>
      </span>
      {node.children.length ? (
        <span className="shrink-0 text-[12px] tabular-nums text-ink-3">{node.children.length}</span>
      ) : null}
    </button>
  );
}

const SECTION = "text-[12px] font-semibold uppercase tracking-[0.06em] text-ink-3";

/** Who someone is, who they report to and who reports to them. HR can change their manager here. */
export function OrgPersonPanel({
  node,
  colorOf,
  canEdit,
  selfService,
  onSelect,
  onShowInChart,
  onClose,
}: {
  node: OrgNode;
  colorOf: (node: OrgNode) => string | undefined;
  canEdit: boolean;
  selfService: boolean;
  onSelect: (id: string) => void;
  onShowInChart: (id: string) => void;
  onClose: () => void;
}) {
  const [changing, setChanging] = useState(false);
  const [managerId, setManagerId] = useState<string | undefined>(node.parent?.id);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // Nobody in their own branch can become their manager: that's a loop.
  const exclude = useMemo(() => [...branchIds(node)], [node]);

  const assign = useUpdateMutation({
    endpoint: `/api/employees/assign-manager/${node.id}`,
    successMessage: "Manager changed",
    refetchKey: "orgChart employee",
  });

  const save = async () => {
    if (!managerId || managerId === node.parent?.id) return setChanging(false);
    setSaving(true);
    setError(null);
    const done = await assign({ managerId }, setError);
    setSaving(false);
    if (done) setChanging(false);
  };

  const color = colorOf(node);

  return (
    <aside
      aria-label={`${node.name} details`}
      className="absolute bottom-3 right-3 top-3 z-20 flex w-[min(340px,calc(100%-24px))] flex-col overflow-hidden rounded-[20px] border border-line-soft bg-white shadow-[0_18px_44px_rgba(20,33,43,0.16)] animate-in fade-in-0 slide-in-from-right-4 duration-200"
    >
      <div className="relative border-b border-[#EEF1F3] px-5 pb-4 pt-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className={cn("absolute right-3 top-3 flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-[#F2F6F7]", focusRing)}
        >
          <CloseIcon className="size-4" />
        </button>
        <Avatars name={node.name} src={node.avatar ?? undefined} size="lg" />
        <h2 className="mt-3 pr-8 font-display text-lg font-semibold capitalize leading-tight tracking-[-0.01em] text-ink">
          {node.name}
        </h2>
        <p className="mt-0.5 text-sm text-ink-2">{node.title || "No job title"}</p>
        <div className="mt-3 flex flex-col gap-1.5 text-[13px] text-ink-2">
          <span className="flex min-w-0 items-center gap-2">
            <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: color ?? "#C4CCD3" }} />
            <span className="truncate">{node.departmentName || "No department"}</span>
          </span>
          {node.locationName ? (
            <span className="flex min-w-0 items-center gap-2">
              <BuildingIcon className="size-3.5 shrink-0 text-ink-3" />
              <span className="truncate">{node.locationName}</span>
            </span>
          ) : null}
          {node.email ? (
            <a href={`mailto:${node.email}`} className="flex min-w-0 items-center gap-2 text-ink-2 no-underline hover:text-primary">
              <MailIcon className="size-3.5 shrink-0 text-ink-3" />
              <span className="truncate">{node.email}</span>
            </a>
          ) : null}
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
        <section className="px-2">
          <h3 className={SECTION}>Reports to</h3>
          <div className="-mx-2 mt-1.5">
            {node.parent ? (
              <PersonRow node={node.parent} color={colorOf(node.parent)} onClick={() => onSelect(node.parent!.id)} />
            ) : (
              <p className="px-2 py-1.5 text-sm text-ink-3">No manager: top of the organisation.</p>
            )}
          </div>

          {canEdit ? (
            changing ? (
              <div className="mt-2 flex flex-col gap-2">
                <EmployeeCombobox
                  value={managerId}
                  onChange={setManagerId}
                  excludeIds={exclude}
                  allowAddNew={false}
                  placeholder="Choose a manager"
                />
                {error ? <FormError message={error} /> : null}
                <div className="flex gap-2">
                  <Button size="sm" onClick={save} isLoading={saving}>
                    Save
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setChanging(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setManagerId(node.parent?.id);
                  setChanging(true);
                }}
                className={cn("mt-1 rounded-md text-[13px] font-semibold text-primary hover:underline", focusRing)}
              >
                Change manager
              </button>
            )
          ) : null}
        </section>

        <section className="px-2">
          <h3 className={SECTION}>
            Direct reports{node.children.length ? ` · ${node.children.length}` : ""}
          </h3>
          {node.children.length ? (
            <>
              <div className="-mx-2 mt-1.5">
                {node.children.map((child) => (
                  <PersonRow key={child.id} node={child} color={colorOf(child)} onClick={() => onSelect(child.id)} />
                ))}
              </div>
              {node.size - 1 > node.children.length ? (
                <p className="mt-1 text-[13px] text-ink-3">{node.size - 1} people in their team in total.</p>
              ) : null}
            </>
          ) : (
            <p className="mt-1.5 text-sm text-ink-3">Nobody reports to them.</p>
          )}
        </section>
      </div>

      <div className="flex gap-2 border-t border-[#EEF1F3] px-4 py-3">
        <Button size="sm" variant="outline" onClick={() => onShowInChart(node.id)}>
          <TargetIcon />
          Show in chart
        </Button>
        {selfService ? null : (
          <Button size="sm" asChild>
            <Link href={`/dashboard/employees/${node.id}`}>View profile</Link>
          </Button>
        )}
      </div>
    </aside>
  );
}
