import { format, subMonths } from "date-fns";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersIcon,
  type IconComponent,
} from "@/shared/ui/icons";

import type { SummaryData } from "../model/types";
import { Skeleton } from "@/shared/ui/dashboard-card";

function delta(current: number, previous: number, lastMonth: string) {
  const diff = current - previous;
  if (diff === 0) return { text: `Same as ${lastMonth}`, dir: 0 as const };
  return {
    text: `${Math.abs(diff)} ${diff > 0 ? "more" : "fewer"} than ${lastMonth}`,
    dir: diff > 0 ? (1 as const) : (-1 as const),
  };
}

/** Total employees · new starters · leavers, each vs last month. */
export function HeadcountTiles({ data }: { data?: SummaryData | null }) {
  const lastMonth = format(subMonths(new Date(), 1), "MMMM");
  const tiles: { label: string; icon: IconComponent; value?: number; prev?: number }[] = [
    {
      label: "Total employees",
      icon: UsersIcon,
      value: data?.totalEmployees,
      prev: data?.previousMonth?.totalEmployees,
    },
    {
      label: "New starters",
      icon: UserPlusIcon,
      value: data?.newStartersCount,
      prev: data?.previousMonth?.newStartersCount,
    },
    {
      label: "Leavers",
      icon: UserMinusIcon,
      value: data?.leaversCount,
      prev: data?.previousMonth?.leaversCount,
    },
  ];

  return (
    <div className="grid grid-cols-3 gap-0 overflow-hidden rounded-2xl border border-line-soft bg-white sm:flex sm:flex-wrap sm:gap-5 sm:overflow-visible sm:border-0 sm:bg-transparent">
      {tiles.map(({ label, icon: Icon, value, prev }, i) => {
        const d =
          typeof value === "number" && typeof prev === "number"
            ? delta(value, prev, lastMonth)
            : null;
        return (
          <section
            key={label}
            aria-label={label}
            className={
              "flex min-w-0 flex-col gap-1 px-3 py-4 sm:flex-[1_1_220px] sm:gap-3.5 sm:rounded-2xl sm:border sm:border-line-soft sm:bg-white sm:px-[22px] sm:py-5" +
              (i > 0 ? " border-l border-line-faint sm:border-l" : "")
            }
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[12.5px] font-medium text-ink-2 sm:text-sm">{label}</h2>
              <span className="hidden size-9 items-center justify-center rounded-[10px] bg-primary-soft text-primary sm:flex">
                <Icon className="size-[19px]" />
              </span>
            </div>
            {typeof value === "number" ? (
              <span className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] text-ink sm:text-4xl">
                {value.toLocaleString()}
              </span>
            ) : (
              <Skeleton className="h-8 w-16 sm:h-9" />
            )}
            {d ? (
              <span className="flex items-center gap-1.5 text-xs text-ink-2 sm:text-[13px]">
                {d.dir === 1 ? <ArrowUpIcon className="size-3.5" strokeWidth={2.2} /> : null}
                {d.dir === -1 ? <ArrowDownIcon className="size-3.5" strokeWidth={2.2} /> : null}
                <span className="sm:hidden">
                  {d.dir === 0 ? "No change" : Math.abs((value ?? 0) - (prev ?? 0))}
                </span>
                <span className="hidden sm:inline">{d.text}</span>
              </span>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
