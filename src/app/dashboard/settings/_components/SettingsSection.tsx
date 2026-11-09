"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { focusRing } from "@/shared/ui/focus-ring";

interface SettingItem {
  title: string;
  description: string;
  icon: React.ReactNode;
  link: string;
}

export default function SettingsSection({ title, items }: { title: string; items: SettingItem[] }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-lg font-semibold tracking-[-0.01em] text-ink">{title}</h2>
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.link}
            href={item.link}
            className={cn(
              "flex items-start gap-4 rounded-[20px] border border-line-soft bg-white p-5 no-underline transition-colors hover:border-[#D3DAE0]",
              focusRing,
            )}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              {item.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold text-ink">{item.title}</span>
              <span className="mt-0.5 block text-sm leading-5 text-ink-2">{item.description}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
