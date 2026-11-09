"use client";

import * as React from "react";
import { useSession } from "next-auth/react";

import { cn } from "@/lib/utils";
import { useReport } from "@/features/reports/hooks/use-report";
import { Button } from "@/shared/ui/button";
import { DashboardCard, EmptyNote, Skeleton } from "@/shared/ui/dashboard-card";
import { FilterSelect } from "@/shared/ui/filter-select";
import { focusRing } from "@/shared/ui/focus-ring";
import { TargetIcon } from "@/shared/ui/icons";
import { LoadError } from "@/shared/ui/load-error";
import PageHeader from "@/shared/ui/page-header";
import { hasPermission } from "@/shared/utils/has-permission";

import { buildOrg, chainOf } from "../model/build-org";
import { layoutOrg } from "../model/layout";
import type { OrgNode, OrgPerson } from "../types/org-chart.type";
import { OrgCanvas, type OrgCanvasHandle } from "./org-canvas";
import { OrgCard } from "./org-card";
import { OrgHealth } from "./org-health";
import { OrgList } from "./org-list";
import { OrgPersonPanel } from "./org-person-panel";
import { OrgSearch } from "./org-search";

type Mode = "chart" | "list";

function useIsSmall() {
  const [small, setSmall] = React.useState(false);
  React.useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setSmall(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return small;
}

/**
 * The whole organisation from one request: built into a tree in the browser,
 * laid out from fixed card sizes, then panned and zoomed. The employee portal
 * uses it too (`selfService`), opening on the signed-in person.
 */
export function OrgChartView({ selfService = false, embedded = false }: { selfService?: boolean; embedded?: boolean }) {
  const { data: session } = useSession();
  const { data, isPending, refetch } = useReport<OrgPerson[]>(["orgChart", "people"], "/api/org-chart/people");

  const org = React.useMemo(() => buildOrg(data ?? []), [data]);
  const meId = (session?.employeeId as string | undefined) ?? undefined;
  const me = meId ? org.byId.get(meId) : undefined;
  const canEdit =
    !selfService && hasPermission((session?.permissions ?? []) as string[], ["employees.assign_manager"]);

  const small = useIsSmall();
  const [mode, setMode] = React.useState<Mode | null>(null);
  const view: Mode = mode ?? (small ? "list" : "chart");
  const [expanded, setExpanded] = React.useState<Set<string> | null>(null);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [department, setDepartment] = React.useState("all");
  const canvas = React.useRef<OrgCanvasHandle>(null);
  const pendingCenter = React.useRef<string | null>(null);
  const placedOnce = React.useRef(false);

  // First view: the top three levels, or in the portal, the path down to you.
  React.useEffect(() => {
    if (expanded || !data) return;
    const open = new Set<string>();
    if (selfService && me) {
      chainOf(me).forEach((node) => open.add(node.id));
      setSelectedId(me.id);
    } else {
      for (const root of org.roots) {
        open.add(root.id);
        root.children.forEach((child) => open.add(child.id));
      }
    }
    setExpanded(open);
  }, [data, expanded, org, me, selfService]);

  const shown = React.useMemo(() => expanded ?? new Set<string>(), [expanded]);
  const layout = React.useMemo(() => layoutOrg(org.roots, shown), [org, shown]);
  const selected = selectedId ? org.byId.get(selectedId) : undefined;
  const highlight = React.useMemo(() => new Set(chainOf(selected).map((node) => node.id)), [selected]);

  const colors = React.useMemo(() => new Map(org.departments.map((d) => [d.id, d.color])), [org]);
  const colorOf = React.useCallback(
    (node: OrgNode) => (node.departmentId ? colors.get(node.departmentId) : undefined),
    [colors],
  );
  const dimmed = React.useCallback(
    (node: OrgNode) => department !== "all" && node.departmentName !== department,
    [department],
  );

  // Fit on first load (portal: centre on you); later, centre on whoever was asked for.
  React.useEffect(() => {
    if (!expanded || view !== "chart") return;
    if (pendingCenter.current && layout.at.has(pendingCenter.current)) {
      const id = pendingCenter.current;
      pendingCenter.current = null;
      requestAnimationFrame(() => canvas.current?.centerOn(id));
      return;
    }
    if (!placedOnce.current) {
      placedOnce.current = true;
      requestAnimationFrame(() => (selfService && me ? canvas.current?.centerOn(me.id) : canvas.current?.fit()));
    }
  }, [layout, expanded, view, selfService, me]);

  const toggle = (id: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /** Opens everyone above them, selects them and brings them into view. */
  const reveal = (id: string) => {
    const node = org.byId.get(id);
    if (!node) return;
    setExpanded((current) => {
      const next = new Set(current);
      chainOf(node.parent ?? undefined).forEach((above) => next.add(above.id));
      return next;
    });
    setSelectedId(id);
    pendingCenter.current = id;
    if (view === "chart" && layout.at.has(id)) {
      pendingCenter.current = null;
      canvas.current?.centerOn(id);
    }
  };

  const expandAll = () => setExpanded(new Set([...org.byId.values()].filter((n) => n.children.length).map((n) => n.id)));
  const collapse = () => {
    setExpanded(new Set(org.roots.map((root) => root.id)));
    placedOnce.current = false;
  };

  const people = React.useMemo(() => [...org.byId.values()].sort((a, b) => a.name.localeCompare(b.name)), [org]);
  const headcount = org.byId.size;

  const header = embedded ? null : (
    <PageHeader
      title="Org chart"
      description={
        data
          ? `${headcount} ${headcount === 1 ? "person" : "people"} · ${org.departments.length} departments · ${org.levels} levels`
          : "Who reports to whom."
      }
    />
  );

  if (isPending) {
    return (
      <>
        {header}
        <Skeleton className="h-[560px] rounded-[20px]" />
      </>
    );
  }
  if (!data) {
    return (
      <>
        {header}
        <LoadError message="The org chart didn’t load." onRetry={() => refetch()} />
      </>
    );
  }
  if (!headcount) {
    return (
      <>
        {header}
        <DashboardCard title="Nobody here yet">
          <EmptyNote>Add employees and their managers to build the chart.</EmptyNote>
        </DashboardCard>
      </>
    );
  }

  return (
    <>
      {header}

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <OrgSearch people={people} onPick={reveal} />
        {org.departments.length > 1 ? (
          <FilterSelect
            value={department}
            onChange={setDepartment}
            allLabel="All departments"
            options={org.departments.map((d) => d.name)}
            label="Highlight a department"
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {me ? (
            <Button variant="outline" size="sm" onClick={() => reveal(me.id)}>
              <TargetIcon />
              Find me
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={expandAll}>
            Expand all
          </Button>
          <Button variant="outline" size="sm" onClick={collapse}>
            Collapse
          </Button>
          <div role="group" aria-label="View" className="flex rounded-xl border border-line-soft bg-white p-0.5">
            {(["chart", "list"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={view === option}
                onClick={() => {
                  setMode(option);
                  placedOnce.current = false;
                }}
                className={cn(
                  "h-8 rounded-[10px] px-3 text-[13px] font-semibold capitalize",
                  view === option ? "bg-primary-soft text-primary" : "text-ink-2 hover:text-ink",
                  focusRing,
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </div>

      {canEdit ? <OrgHealth issues={org.issues} onSelect={reveal} /> : null}

      <div
        className={cn(
          "relative overflow-hidden rounded-[20px] border border-line-soft bg-[#F7F9FA]",
          embedded ? "h-[min(640px,calc(100dvh-220px))]" : "h-[calc(100dvh-300px)] min-h-[520px]",
        )}
      >
        {view === "chart" ? (
          <OrgCanvas
            ref={canvas}
            layout={layout}
            highlight={highlight}
            className="h-full w-full"
            renderCard={(node) => (
              <OrgCard
                node={node}
                color={colorOf(node)}
                selected={node.id === selectedId}
                dimmed={dimmed(node)}
                isMe={node.id === meId}
                expanded={shown.has(node.id)}
                onSelect={() => setSelectedId(node.id)}
                onToggle={() => toggle(node.id)}
              />
            )}
          />
        ) : (
          <OrgList
            roots={org.roots}
            expanded={shown}
            selectedId={selectedId}
            meId={meId}
            colorOf={colorOf}
            dimmed={dimmed}
            onToggle={toggle}
            onSelect={setSelectedId}
          />
        )}

        {selected ? (
          <OrgPersonPanel
            key={selected.id}
            node={selected}
            colorOf={colorOf}
            canEdit={canEdit}
            selfService={selfService}
            onSelect={reveal}
            onShowInChart={(id) => {
              setMode("chart");
              reveal(id);
            }}
            onClose={() => setSelectedId(null)}
          />
        ) : null}
      </div>
    </>
  );
}
