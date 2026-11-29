"use client";

import { useState } from "react";

import { DashboardCard } from "@/shared/ui/dashboard-card";

import { useFeedbackRequests } from "../api";
import { GiveFeedbackDialog, type GiveFeedbackTarget } from "./give-feedback-dialog";
import { RequestRow } from "./task-feedback-card";

/** Colleagues waiting on this user's feedback. Hidden when there are none. */
export function FeedbackRequestsCard() {
  const { data } = useFeedbackRequests();
  const [giving, setGiving] = useState<GiveFeedbackTarget | null>(null);
  const inbox = data?.inbox ?? [];
  if (!inbox.length) return null;

  return (
    <DashboardCard title={inbox.length === 1 ? "1 request for your feedback" : `${inbox.length} requests for your feedback`}>
      <ul className="flex flex-col gap-2">
        {inbox.map((request) => (
          <RequestRow key={request.id} request={request} onGive={setGiving} showTask />
        ))}
      </ul>
      <GiveFeedbackDialog target={giving} onClose={() => setGiving(null)} />
    </DashboardCard>
  );
}
