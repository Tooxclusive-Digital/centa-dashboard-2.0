"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";

import { axiosInstance } from "@/lib/axios";
import { cn } from "@/lib/utils";
import {
  onboardingTaskLabels,
  type OnboardingTaskKey,
} from "@/shared/constants/onboardingTasks";
import { focusRing } from "@/shared/ui/focus-ring";
import {
  ArrowRightIcon,
  BriefcaseIcon,
  CalendarIcon,
  CheckIcon,
  ChecklistIcon,
  ClockIcon,
  CloseIcon,
  TargetIcon,
  UsersIcon,
  WalletIcon,
  type IconComponent,
} from "@/shared/ui/icons";
import { Sheet, SheetContent, SheetTitle } from "@/shared/ui/sheet";

const DISMISS_KEY = "centa:setup-banner-dismissed";

const REQUIRED_ICONS: Record<OnboardingTaskKey, IconComponent> = {
  payroll: WalletIcon,
  staff: UsersIcon,
};

// Optional modules (unchanged from the previous checklist drawer).
const OPTIONAL_MODULES: {
  key: string;
  label: string;
  description: string;
  url: string;
  Icon: IconComponent;
}[] = [
  {
    key: "performance",
    label: "Performance setup",
    description: "General settings, tasks, competencies and templates.",
    url: "/dashboard/performance/checklist",
    Icon: TargetIcon,
  },
  {
    key: "hiring",
    label: "Hiring setup",
    description: "Pipeline, scorecards, email and offer templates, jobs.",
    url: "/dashboard/recruitment/checklist",
    Icon: BriefcaseIcon,
  },
  {
    key: "attendance",
    label: "Attendance setup",
    description: "General settings, shifts, rota and office locations.",
    url: "/dashboard/attendance/checklist",
    Icon: ClockIcon,
  },
  {
    key: "leave",
    label: "Time off setup",
    description: "Leave settings, types and policies, holidays, blocked days.",
    url: "/dashboard/leave/checklist",
    Icon: CalendarIcon,
  },
];

/** "Payroll Setup" → "Payroll setup" */
const sentence = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

/**
 * "Finish setting up Centa" banner + checklist sheet. Shown while the
 * company summary reports `onboardingTaskCompleted === false`.
 */
export function SetupProgress({ incomplete }: { incomplete: boolean }) {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(window.sessionStorage.getItem(DISMISS_KEY) === "1");
    } catch {
      /* storage unavailable */
    }
  }, []);

  const { data: tasks } = useQuery<Record<string, boolean>>({
    queryKey: ["onboarding"],
    queryFn: async () => {
      const res = await axiosInstance.get("/api/company-settings/onboarding");
      return res.data.data;
    },
    enabled: !!session?.backendTokens?.accessToken && incomplete,
  });

  if (!incomplete || dismissed || !tasks) return null;

  const entries = Object.entries(tasks) as [string, boolean][];
  const done = entries.filter(([, ok]) => ok).length;
  const total = entries.length;
  if (total === 0 || done === total) return null;

  const next = entries
    .filter(([, ok]) => !ok)
    .map(([key]) => onboardingTaskLabels[key as OnboardingTaskKey]?.label ?? key)
    .map(sentence);

  const dismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* storage unavailable */
    }
  };

  return (
    <>
      <section
        aria-label="Finish setting up Centa"
        className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-2xl border border-line-soft bg-white py-4 pl-5 pr-4"
      >
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <ChecklistIcon className="size-[22px]" />
        </div>
        <div className="flex min-w-[220px] flex-[1_1_260px] flex-col gap-[3px]">
          <span className="text-[15.5px] font-semibold text-ink">
            Finish setting up Centa
          </span>
          <span className="text-sm text-ink-2">
            {done} of {total} done
            {next.length ? ` · ${next.join(" and ")} ${next.length > 1 ? "are" : "is"} next` : ""}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={done}
          className="h-1.5 flex-[0_1_180px] overflow-hidden rounded-full bg-[#EDF0F2]"
        >
          <div
            className="h-1.5 rounded-full bg-primary"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(
              "inline-flex h-10 cursor-pointer items-center rounded-[10px] border-[1.5px] border-line px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-[#F3F5F7]",
              focusRing,
            )}
          >
            Continue setup
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss setup reminder"
            className={cn(
              "flex size-10 cursor-pointer items-center justify-center rounded-[10px] text-ink-3 transition-colors hover:bg-[#E9EDF0] hover:text-ink",
              focusRing,
            )}
          >
            <CloseIcon className="size-[18px]" strokeWidth={2} />
          </button>
        </div>
      </section>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-6 overflow-y-auto border-l border-line-soft bg-white p-6 text-ink sm:max-w-[440px]"
        >
          <div className="flex flex-col gap-1.5 pr-8">
            <SheetTitle className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
              Get Centa ready
            </SheetTitle>
            <p className="text-sm text-ink-2">
              {done} of {total} required steps done
            </p>
            <div
              aria-hidden="true"
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EDF0F2]"
            >
              <div
                className="h-1.5 rounded-full bg-primary"
                style={{ width: `${(done / total) * 100}%` }}
              />
            </div>
          </div>

          <ul className="flex flex-col gap-2.5">
            {entries.map(([key, ok]) => {
              const meta = onboardingTaskLabels[key as OnboardingTaskKey];
              const Icon = REQUIRED_ICONS[key as OnboardingTaskKey] ?? ChecklistIcon;
              return (
                <li key={key}>
                  <TaskRow
                    icon={Icon}
                    label={sentence(meta?.label ?? key)}
                    description={meta?.description}
                    href={meta?.url ?? "#"}
                    status={ok ? "done" : "todo"}
                  />
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-3">
              Optional
            </h3>
            <ul className="flex flex-col gap-2.5">
              {OPTIONAL_MODULES.map((m) => (
                <li key={m.key}>
                  <TaskRow
                    icon={m.Icon}
                    label={m.label}
                    description={m.description}
                    href={m.url}
                    status="optional"
                  />
                </li>
              ))}
            </ul>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function TaskRow({
  icon: Icon,
  label,
  description,
  href,
  status,
}: {
  icon: IconComponent;
  label: string;
  description?: string;
  href: string;
  status: "done" | "todo" | "optional";
}) {
  const body = (
    <>
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          status === "done"
            ? "bg-success-soft text-success-ink"
            : "bg-primary-soft text-primary",
        )}
      >
        {status === "done" ? <CheckIcon strokeWidth={2.4} /> : <Icon />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-semibold text-ink">{label}</span>
        {description ? (
          <span className="text-[13px] leading-snug text-ink-3">{description}</span>
        ) : null}
      </span>
      {status === "done" ? (
        <span className="shrink-0 rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success-ink">
          Done
        </span>
      ) : (
        <ArrowRightIcon className="size-[18px] text-primary" strokeWidth={2} />
      )}
    </>
  );

  const shell =
    "flex items-center gap-3.5 rounded-2xl border-[1.5px] border-line-soft p-3.5";

  if (status === "done") return <div className={shell}>{body}</div>;

  return (
    <Link
      href={href}
      className={cn(
        shell,
        "no-underline transition-colors hover:border-primary hover:bg-[#F7FBFB]",
        focusRing,
      )}
    >
      {body}
    </Link>
  );
}
