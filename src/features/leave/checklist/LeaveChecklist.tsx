// app/(dashboard)/leave/_components/LeaveChecklist.tsx
"use client";

import ChecklistCard, { TaskMeta } from "@/shared/ui/checklist-card";
import {
  FaCogs,
  FaClipboardList,
  FaUmbrellaBeach,
  FaBan,
  FaLock,
} from "react-icons/fa";

export default function LeaveChecklist() {
  const LEAVE_TASK_META: Record<string, TaskMeta> = {
    leave_settings: {
      label: "Leave settings",
      description: "Configure global time-off rules and defaults.",
      icon: FaCogs,
      url: "/dashboard/time/settings/leave",
      tags: ["extra"],
    },
    leave_types_policies: {
      label: "Leave types and policies",
      description: "Define leave categories and entitlement rules.",
      icon: FaClipboardList,
      url: "/dashboard/time/settings/leave-types",
      tags: ["extra"],
    },
    holidays: {
      label: "Holidays",
      description: "Add public holidays for your locations.",
      icon: FaUmbrellaBeach,
      url: "/dashboard/leave/holidays",
      tags: ["extra"],
    },
    blocked_days: {
      label: "Blocked days",
      description: "Prevent time off on critical dates.",
      icon: FaBan,
      url: "/dashboard/leave/blocked-days",
      tags: ["extra"],
    },
    reserved_days: {
      label: "Reserved days",
      description: "Ring-fence days for special use.",
      icon: FaLock,
      url: "/dashboard/leave/reserved-days",
      tags: ["extra"],
    },
  };
  return (
    <ChecklistCard
      title="Leave setup"
      fetchUrl="/api/checklist/leave-progress"
      queryKey={["leave-checklist"]}
      taskMeta={LEAVE_TASK_META}
      showCompleteBanner={false}
      requireSessionToken
    />
  );
}
