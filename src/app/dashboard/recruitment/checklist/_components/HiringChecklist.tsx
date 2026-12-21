"use client";

import React from "react";
import ChecklistCard, { TaskMeta } from "@/shared/ui/checklist-card";
import {
  FaBriefcase,
  FaClipboardCheck,
  FaProjectDiagram,
} from "react-icons/fa";
import { MdEmail, MdWorkOutline } from "react-icons/md";
import { FcCalendar } from "react-icons/fc";

const TASK_META: Record<string, TaskMeta> = {
  pipeline: {
    label: "Hiring pipeline",
    description: "Set up stages to manage candidate progress.",
    icon: FaProjectDiagram, // pick a Lucide icon
    url: "/dashboard/recruitment/settings/pipeline",
    tags: ["extra"],
  },
  scorecards: {
    label: "Scorecards",
    description: "Standardize how interviewers evaluate candidates.",
    icon: FaClipboardCheck,
    url: "/dashboard/recruitment/settings/scorecards",
    tags: ["extra"],
  },
  email_templates: {
    label: "Email templates",
    description: "Save reusable messages for candidate communication.",
    icon: MdEmail,
    url: "/dashboard/recruitment/settings/email-templates",
    tags: ["extra"],
  },
  offer_templates: {
    label: "Offer templates",
    description: "Create offer letter templates for faster hiring.",
    icon: MdWorkOutline,
    url: "/dashboard/recruitment/settings/offer-templates",
    tags: ["extra"],
  },
  create_jobs: {
    label: "Create jobs",
    description: "Post new job openings and start accepting candidates.",
    icon: FaBriefcase,
    url: "/dashboard/recruitment/jobs/create",
    tags: ["extra"],
  },
  google_integration: {
    label: "Calendar for interviews",
    description: "Turn on Google or Outlook, so interviews get invites and a video link.",
    icon: FcCalendar,
    url: "/dashboard/settings/integrations",
    tags: ["extra"],
  },
};

export default function HiringChecklist() {
  return (
    <ChecklistCard
      title="Hiring setup"
      fetchUrl="/api/checklist/hiring-progress"
      queryKey={["hiring-checklist"]}
      taskMeta={TASK_META}
      showCompleteBanner={false} // no requireds by default
      requireSessionToken
    />
  );
}
