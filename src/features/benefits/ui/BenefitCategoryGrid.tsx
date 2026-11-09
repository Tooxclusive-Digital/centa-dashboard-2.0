"use client";

import React from "react";
import Link from "next/link";
import { HeartPulse, Activity, Gift, PiggyBank, Bus } from "lucide-react";
import { FaHeart, FaWheelchair } from "react-icons/fa";
import { FaTooth } from "react-icons/fa6";
import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";
import { BenefitPlan } from "@/types/benefits.type";
import { categoryMeta } from "../config/benefit.constants";

export default function BenefitCategoryGrid({
  plans,
}: {
  plans: BenefitPlan[];
}) {
  const uniqueCategories = Array.from(
    new Set(plans.map((plan) => plan.category)),
  );

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-4">
      {uniqueCategories.map((category) => {
        const planCount = plans.filter((p) => p.category === category).length;
        const meta = categoryMeta[category as keyof typeof categoryMeta];

        if (!meta || planCount === 0) return null;

        return (
          <Link
            href={`/ess/benefits/enroll?category=${encodeURIComponent(
              category,
            )}`}
            className={cn("flex w-full flex-col gap-3 rounded-[20px] border border-line-soft bg-white p-5 no-underline transition-colors hover:border-primary", focusRing)}
            key={category}
          >
            <div className="flex flex-row items-start justify-between gap-4">
              {meta.icon}
            </div>

            <div className="flex flex-col gap-0.5">
              <h3 className="text-[15px] font-semibold text-ink">{category}</h3>
              <p className="text-[13px] text-ink-3">
                {planCount} plan{planCount > 1 ? "s" : ""} available
              </p>
            </div>

            <p className="text-sm leading-relaxed text-ink-2">{meta.description}</p>
          </Link>
        );
      })}
    </div>
  );
}
