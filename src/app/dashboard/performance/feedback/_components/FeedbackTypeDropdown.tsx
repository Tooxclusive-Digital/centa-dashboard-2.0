"use client";

import Link from "next/link";

import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { ChevronDownIcon, MessageIcon } from "@/shared/ui/icons";

import { FEEDBACK_TYPE_LABELS, type FeedbackType } from "./feedback-form";

type FeedbackRule = { type: FeedbackType; enabled: boolean };
type FeedbackSettings = { rules: { employee?: FeedbackRule[]; manager?: FeedbackRule[] } };

type Props = {
  settings: FeedbackSettings;
  userRole: string;
  /** The feedback list the new page belongs to. */
  basePath: string;
};

/** "Give feedback", listing the kinds this role may send; each opens its own page. */
export default function FeedbackTypeDropdown({ settings, userRole, basePath }: Props) {
  const isPrivileged = ["super_admin", "hr", "hr_manager", "admin"].includes(userRole);
  const simplifiedRole: "employee" | "manager" = ["manager", "team_lead"].includes(userRole)
    ? "manager"
    : "employee";

  const allowedTypes: FeedbackType[] =
    simplifiedRole === "manager"
      ? ["self", "peer", "employee_to_manager", "manager_to_employee"]
      : ["self", "peer", "employee_to_manager"];

  const enabledTypes: FeedbackType[] = isPrivileged
    ? ["self", "peer", "manager_to_employee", "employee_to_manager"]
    : (settings?.rules?.[simplifiedRole] || [])
        .filter((rule) => rule.enabled && allowedTypes.includes(rule.type))
        .map((rule) => rule.type);

  if (enabledTypes.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <MessageIcon />
          Give feedback
          <ChevronDownIcon className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {enabledTypes.map((type) => (
          <DropdownMenuItem key={type} asChild>
            <Link href={`${basePath}/new?type=${type}`}>{FEEDBACK_TYPE_LABELS[type]}</Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
