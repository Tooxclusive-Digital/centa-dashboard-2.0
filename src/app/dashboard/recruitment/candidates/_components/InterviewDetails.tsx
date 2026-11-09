"use client";

import { useState } from "react";
import { format } from "date-fns";

import { DetailRow } from "@/app/dashboard/performance/_components/detail-row";
import { Button } from "@/shared/ui/button";
import { DashboardCard } from "@/shared/ui/dashboard-card";
import type { ApplicationDetails } from "@/types/application";

import { ScheduleInterviewModal } from "../../interviews/_components/ScheduleInterviewModal";

export default function InterviewDetails({ data }: { data: ApplicationDetails }) {
  const [showModal, setShowModal] = useState(false);
  const interview = data.interview;
  if (!interview) return null;

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <DashboardCard
        title="Interview"
        action={interview.eventId ? <Button onClick={() => setShowModal(true)}>Reschedule</Button> : undefined}
      >
        <dl>
          <DetailRow label="Stage">
            <span className="capitalize">{interview.stage.replace(/_/g, " ")}</span>
          </DetailRow>
          <DetailRow label="When">{format(new Date(interview.scheduledFor), "d MMM yyyy, h:mm a")}</DetailRow>
          <DetailRow label="Duration">{interview.durationMins} minutes</DetailRow>
          <DetailRow label="Status">
            <span className="capitalize">{interview.status}</span>
          </DetailRow>
          <DetailRow label="Mode">
            <span className="capitalize">{interview.mode}</span>
          </DetailRow>
          {interview.meetingLink ? (
            <DetailRow label="Meeting link">
              <a href={interview.meetingLink} target="_blank" rel="noopener noreferrer" className="text-primary">
                Join meeting
              </a>
            </DetailRow>
          ) : null}
        </dl>
      </DashboardCard>

      <DashboardCard title="Interviewers">
        <ul className="flex flex-col gap-2 text-sm">
          {interview.interviewers.map((person) => (
            <li key={person.id} className="flex flex-wrap justify-between gap-x-3">
              <span className="font-medium capitalize text-ink">{person.name}</span>
              <span className="text-ink-3">{person.email}</span>
            </li>
          ))}
        </ul>
      </DashboardCard>

      <ScheduleInterviewModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        applicationId={data.application.id}
        candidateEmail={data.candidate.email || ""}
        stage="onsite"
        eventId={interview.eventId}
        interviewId={interview.id}
      />
    </div>
  );
}
