"use client";

import { useSession } from "next-auth/react";
import { FiAlertCircle, FiCalendar } from "react-icons/fi";

import { Button } from "@/shared/ui/button";

import { useAvailability, useMyIntegrations, type CalendarFeature } from "../api";
import { useConnect } from "../use-connect";

const VIDEO: Record<string, string> = {
  google_calendar: "a Meet link",
  microsoft_calendar: "a Teams link",
};

/**
 * Under a booking form: where the meeting will go. Once someone has
 * connected a calendar, it's on theirs with a video link; otherwise, a way
 * to connect one (this page is where they come back to).
 */
export function BookingCalendarNote({
  feature,
  video = true,
  fallback,
}: {
  feature: CalendarFeature;
  /** Whether this booking gets a video link (not for in-person interviews). */
  video?: boolean;
  /** What happens without a connected calendar. */
  fallback?: string;
}) {
  const mine = useMyIntegrations();
  const { connect, pending } = useConnect();
  if (!Array.isArray(mine.data?.calendars) || !mine.data?.features?.[feature]) {
    return fallback ? <p className="text-[13px] text-ink-3">{fallback}</p> : null;
  }

  const connected = mine.data.calendars.find(
    (c) => c.connection?.status === "active" && c.available,
  );
  if (connected) {
    return (
      <p className="flex items-start gap-2 text-[13px] text-ink-2">
        <FiCalendar className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        <span>
          Goes on your {connected.name}
          {connected.connection?.accountLabel ? ` (${connected.connection.accountLabel})` : ""}
          {video ? ` with ${VIDEO[connected.provider]}` : ""}, and everyone is invited.
        </span>
      </p>
    );
  }

  const offered = mine.data.calendars.filter((c) => c.available);
  if (!offered.length) {
    return fallback ? <p className="text-[13px] text-ink-3">{fallback}</p> : null;
  }
  return (
    <div className="flex flex-col gap-2.5 rounded-[14px] bg-surface px-4 py-3">
      <p className="text-[13px] text-ink-2">
        Connect your calendar to put this on it{video ? " with a video link" : ""}, invite everyone,
        and see when people are busy.{fallback ? ` ${fallback}` : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        {offered.map((calendar) => (
          <Button
            key={calendar.provider}
            type="button"
            size="sm"
            variant="outline"
            isLoading={pending === calendar.provider}
            onClick={() => connect(calendar.provider)}
          >
            Connect {calendar.name}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** "Sani is busy then": from connected calendars, for the time being booked. */
export function BusyWarning({
  userIds,
  employeeIds,
  start,
  minutes,
}: {
  userIds?: string[];
  employeeIds?: string[];
  start: Date | null;
  minutes: number;
}) {
  const { data: session } = useSession();
  const availability = useAvailability({ userIds, employeeIds, start, minutes });
  const busy = (Array.isArray(availability.data) ? availability.data : []).filter(
    (a) => a.status === "busy",
  );
  if (!busy.length) return null;
  const me = session?.user?.id;
  const names = busy.map((a) => (a.userId === me ? "You" : a.name));
  const text =
    names.length === 1
      ? `${names[0]} ${names[0] === "You" ? "are" : "is"} busy then`
      : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are busy then`;
  return (
    <p role="status" className="flex items-start gap-2 text-[13px] font-medium text-warning-ink">
      <FiAlertCircle className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{text}, by their calendar.</span>
    </p>
  );
}
