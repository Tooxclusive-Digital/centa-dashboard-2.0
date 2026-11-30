"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";

import {
  useSalesCentaOptions,
  useSalesCentaPerson,
  type SalesCentaPerson,
} from "../api";
import { roleLabel } from "../roles";
import { AccessStep, accessToast } from "./access-step";
import { PromptList } from "./prompt-list";

const day = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));

/**
 * A person's SalesCenta access on their profile: on it (role and store), on
 * its way, ended, or "Give SalesCenta access". Hidden when SalesCenta isn't
 * connected and they were never on it.
 */
export function SalesCentaCard({
  employeeId,
  name,
}: {
  employeeId: string;
  name: string;
}) {
  const { data: session } = useSession();
  const permissions = (session?.permissions ?? []) as string[];
  const canGive =
    permissions.includes("employees.manage") ||
    permissions.includes("integrations.manage");
  const queryClient = useQueryClient();
  const person = useSalesCentaPerson(employeeId);
  const options = useSalesCentaOptions(Boolean(person.data?.connected));
  const [giving, setGiving] = useState(false);

  const data = person.data;
  if (!data || (!data.connected && !data.link)) return null;

  const roles = options.data?.roles ?? [];
  const stores = options.data?.stores ?? [];
  const firstName = name.split(" ")[0] || "them";
  const state = describe(data, {
    role: (roleName) => roleLabel(roleName, roles),
    stores: (ids) =>
      ids
        .map((id) => stores.find((s) => s.id === id)?.name)
        .filter(Boolean)
        .join(", "),
  });
  const creating =
    data.latestChange?.kind === "staff.create" &&
    data.latestChange.status === "pending";
  const showGive = data.connected && canGive && !data.link?.active && !creating;

  const closeDialog = () => {
    setGiving(false);
    // Fresh suggestions next time.
    queryClient.removeQueries({
      queryKey: ["integrations", "salescenta", "suggestions"],
    });
  };

  return (
    <>
      <DashboardCard
        title="SalesCenta"
        action={
          showGive ? (
            <Button size="sm" variant="outline" onClick={() => setGiving(true)}>
              Give SalesCenta access
            </Button>
          ) : null
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-ink">{state.title}</p>
            {state.detail ? (
              <p className="text-[13px] text-ink-3">{state.detail}</p>
            ) : null}
            {state.problem ? (
              <p className="text-[13px] text-danger-ink">{state.problem}</p>
            ) : null}
          </div>
          {data.prompts.length ? (
            <div className="rounded-[14px] bg-warning-soft px-4 py-3">
              <PromptList prompts={data.prompts} canAnswer={canGive} />
            </div>
          ) : null}
        </div>
      </DashboardCard>

      <Dialog
        open={giving}
        onOpenChange={(open) => (open ? setGiving(true) : closeDialog())}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Give {firstName} SalesCenta access</DialogTitle>
            <DialogDescription>
              Suggested from what your company already does. They’ll get an
              invite by email.
            </DialogDescription>
          </DialogHeader>
          {giving ? (
            <AccessStep
              employeeIds={[employeeId]}
              onDone={(result) => {
                toast.success(accessToast(result));
                closeDialog();
              }}
              renderActions={(actions) => (
                <DialogFooter>
                  {actions?.problem ? (
                    <span className="mr-auto self-center text-[13px] text-danger-ink">
                      {actions.problem}
                    </span>
                  ) : null}
                  <Button variant="outline" onClick={closeDialog}>
                    {actions?.nothingToAsk ? "Close" : "Cancel"}
                  </Button>
                  {actions && !actions.nothingToAsk ? (
                    <Button
                      disabled={actions.disabled}
                      isLoading={actions.pending}
                      onClick={actions.submit}
                    >
                      {actions.label}
                    </Button>
                  ) : null}
                </DialogFooter>
              )}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

const CHANGES: Record<string, string> = {
  "staff.create": "Giving access",
  "staff.update": "Changing their access",
  "staff.offboard": "Switching them off",
  links: "Linking them",
};

function describe(
  data: SalesCentaPerson,
  names: {
    role: (name: string | null) => string | null;
    stores: (ids: string[]) => string;
  },
): { title: string; detail: string | null; problem: string | null } {
  const change = data.latestChange;
  const failed =
    change?.status === "failed"
      ? `${CHANGES[change.kind] ?? "The last change"} didn’t go through${change.error ? `: ${change.error}` : "."}`
      : null;
  const onItsWay =
    change?.status === "pending"
      ? `${CHANGES[change.kind] ?? "A change"} is on its way.`
      : null;

  if (data.link?.active) {
    const role = names.role(data.link.roleName);
    const access = data.link.allStores
      ? [role, "all stores"].filter(Boolean).join(", ")
      : [role, names.stores(data.link.storeIds)].filter(Boolean).join(" at ");
    return {
      title: "On SalesCenta",
      detail:
        onItsWay ??
        [access, `Linked ${day(data.link.linkedAt)}`]
          .filter(Boolean)
          .join(" · "),
      problem: failed,
    };
  }
  if (data.link?.endedAt) {
    return {
      title: "No longer on SalesCenta",
      detail: onItsWay ?? `Access ended ${day(data.link.endedAt)}`,
      problem: failed,
    };
  }
  if (change?.kind === "staff.create" && change.status === "pending") {
    return {
      title: "Being added to SalesCenta",
      detail: "Their invite is on its way.",
      problem: null,
    };
  }
  return { title: "Not on SalesCenta", detail: null, problem: failed };
}
