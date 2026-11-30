import Image from "next/image";
import { FcGoogle } from "react-icons/fc";
import { PiCalendarDots, PiMicrosoftOutlookLogo } from "react-icons/pi";
import { SiGooglecalendar, SiSlack } from "react-icons/si";

import { cn } from "@/lib/utils";

import salescentaLogo from "./salescenta-logo.png";

export type IntegrationKey =
  | "google_calendar"
  | "microsoft_calendar"
  | "slack"
  | "salescenta"
  | "calendar_feeds"
  | "google_workspace";

const MARKS: Record<IntegrationKey, { icon: React.ReactNode; tint: string }> = {
  google_calendar: {
    icon: <SiGooglecalendar className="text-[#4285F4]" />,
    tint: "bg-[#EAF1FE]",
  },
  microsoft_calendar: {
    icon: <PiMicrosoftOutlookLogo className="text-[#0F6CBD]" />,
    tint: "bg-[#E8F1FA]",
  },
  slack: { icon: <SiSlack className="text-[#4A154B]" />, tint: "bg-[#F4EDF4]" },
  // Sized by the mark's font size, like the icons.
  salescenta: {
    icon: <Image src={salescentaLogo} alt="" className="size-[1em]" />,
    tint: "bg-[#EAF1FB]",
  },
  calendar_feeds: { icon: <PiCalendarDots className="text-primary" />, tint: "bg-primary-soft" },
  google_workspace: { icon: <FcGoogle />, tint: "bg-surface" },
};

/** The integration's mark on a soft tile in its own colour. */
export function BrandMark({
  integration,
  size = "md",
  className,
}: {
  integration: IntegrationKey;
  size?: "sm" | "md";
  className?: string;
}) {
  const mark = MARKS[integration];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[12px]",
        size === "md" ? "size-11 text-[22px]" : "size-8 text-base",
        mark.tint,
        className,
      )}
    >
      {mark.icon}
    </span>
  );
}
