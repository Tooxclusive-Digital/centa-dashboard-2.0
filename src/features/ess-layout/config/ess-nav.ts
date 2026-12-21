import type { NavLink, NavSection } from "@/features/app-shell/config/admin-nav";
import {
  BoxIcon,
  CalendarIcon,
  ClockIcon,
  GiftIcon,
  GraduationCapIcon,
  GridIcon,
  InboxIcon,
  MessageIcon,
  ReceiptIcon,
  TargetIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from "@/shared/ui/icons";

/**
 * Employee portal navigation. Same structure as the admin sidebar, and the
 * permissions are unchanged from the previous portal menu.
 */
const LOGIN = "ess.login";

const link = (label: string, href: string, ...permissions: string[]): NavLink => ({
  kind: "link",
  label,
  href,
  permissions: [LOGIN, ...permissions],
});

export const ESS_NAV: readonly NavSection[] = [
  {
    modules: [
      { key: "home", label: "Home", href: "/ess", icon: GridIcon, permissions: [LOGIN] },
      {
        key: "messages",
        label: "Messages",
        href: "/ess/messages",
        icon: MessageIcon,
        permissions: [LOGIN],
        badge: "messages",
      },
      {
        key: "approvals",
        label: "Approvals",
        href: "/ess/approvals",
        icon: InboxIcon,
        permissions: [LOGIN],
        badge: "approvals",
      },
      {
        key: "team",
        label: "My team",
        href: "/ess/team",
        icon: UsersIcon,
        permissions: [LOGIN],
        badge: "team",
      },
      {
        key: "profile",
        label: "Profile",
        href: "/ess/profile",
        icon: UserIcon,
        permissions: [LOGIN, "employees.read_self"],
      },
    ],
  },
  {
    label: "Time",
    modules: [
      {
        key: "timesheet",
        label: "Timesheet",
        href: "/ess/attendance",
        icon: ClockIcon,
        permissions: [LOGIN, "attendance.clockin"],
      },
      {
        key: "leave",
        label: "Leave",
        href: "/ess/leave",
        icon: CalendarIcon,
        permissions: [LOGIN, "leave.request.create"],
      },
    ],
  },
  {
    label: "Growth",
    modules: [
      {
        key: "performance",
        label: "Performance",
        href: "/ess/performance/goals",
        icon: TargetIcon,
        permissions: [LOGIN, "performance.read"],
        children: [
          link("Tasks", "/ess/performance/goals", "performance.goals.read"),
          link("My KPIs", "/ess/performance/kpis", "performance.goals.read"),
          link("Objectives", "/ess/performance/objectives", "performance.goals.read"),
          link("1-on-1s", "/ess/performance/one-on-ones", "performance.read"),
          link("Feedback", "/ess/performance/feedback", "performance.reviews.submit_self"),
          link("Appraisals", "/ess/performance/reviews", "performance.reviews.read"),
        ],
      },
      // Anyone can be given a course.
      { key: "learning", label: "My learning", href: "/ess/learning", icon: GraduationCapIcon, permissions: [LOGIN] },
    ],
  },
  {
    label: "Pay and perks",
    modules: [
      {
        key: "loans",
        label: "Salary advance",
        href: "/ess/loans",
        icon: WalletIcon,
        permissions: [LOGIN, "salary_advance.request"],
      },
      {
        key: "reimbursements",
        label: "Reimbursements",
        href: "/ess/reimbursements",
        icon: ReceiptIcon,
        permissions: [LOGIN, "expenses.read"],
      },
      {
        key: "benefits",
        label: "Benefits",
        href: "/ess/benefits",
        icon: GiftIcon,
        permissions: [LOGIN, "benefits.read"],
      },
      {
        key: "assets",
        label: "Assets",
        href: "/ess/assets",
        icon: BoxIcon,
        permissions: [LOGIN, "assets.request.read"],
      },
    ],
  },
];
