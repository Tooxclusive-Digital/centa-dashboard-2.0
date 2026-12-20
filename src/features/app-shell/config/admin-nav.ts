import { ANY_REPORT_PERMISSIONS, REPORTS_HOME } from "@/features/reports/config/catalog";
import {
  BoxIcon,
  BriefcaseIcon,
  BuildingIcon,
  CalendarIcon,
  ChartIcon,
  ClockIcon,
  FolderIcon,
  GiftIcon,
  GridIcon,
  HeartIcon,
  InboxIcon,
  MessageIcon,
  ReceiptIcon,
  TargetIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
  type IconComponent,
} from "@/shared/ui/icons";

/**
 * Admin navigation. Links and permissions mirror the previous sidebar config
 * 1-on-1; every item also needs "dashboard.login".
 * Permissions are ALL-of (see shared/utils/has-permission).
 */

export type NavLink = {
  kind: "link";
  label: string;
  href: string;
  permissions: readonly string[];
  /** Shown beside the label in the menu; else the label's icon in nav-icons. */
  icon?: IconComponent;
};

/**
 * Starts a new group in a module's menu, optionally under a small heading.
 * With `groups`, the links after it are the module's settings: the rail's
 * panel gathers them under Settings, at the end; the portal's list shows
 * them indented under the heading.
 */
export type NavDivider = { kind: "divider"; label?: string; groups?: boolean };

export type NavChild = NavLink | NavDivider;

export type NavModule = {
  key: string;
  label: string;
  /** Landing page (command menu, and the module's own link). */
  href: string;
  icon: IconComponent;
  permissions: readonly string[];
  /** Also needs at least one of these, when set. */
  anyPermissions?: readonly string[];
  /**
   * The module's pages that aren't in the menu (its setup checklist, opened
   * from the dashboard's "Finish setting up Centa"). On one, you're still in
   * the module, with no page marked as the one you're on.
   */
  unlisted?: readonly string[];
  children?: readonly NavChild[];
  /**
   * Shown only to people it applies to. "approvals" also carries a live
   * count; "messages" is for everyone, with your unread count.
   */
  badge?: "approvals" | "team" | "messages";
};

/**
 * A group of modules. In the dashboard each one is an area in the icon rail
 * (key, label and icon all set), and its modules fill the panel beside it.
 * The employee portal's menu is a plain list: a small heading per group,
 * none for the top one.
 */
export type NavSection = {
  key?: string;
  label?: string;
  icon?: IconComponent;
  modules: readonly NavModule[];
};

/** An area of the dashboard: one icon in the rail, and the panel of pages it opens. */
export type NavArea = NavSection & {
  key: string;
  label: string;
  icon: IconComponent;
  /**
   * Its band in the rail: your own areas, the company's, then Reports and
   * Settings. A line parts one band from the next.
   */
  band: NavBand;
};

export type NavBand = "you" | "company" | "admin";

const LOGIN = "dashboard.login";

const link = (
  label: string,
  href: string,
  ...permissions: string[]
): NavLink => ({ kind: "link", label, href, permissions: [LOGIN, ...permissions] });

/** A module's settings pages: they follow it. In the rail's panel they go under Settings, at the end. */
const grouped = (label: "Settings"): NavDivider => ({ kind: "divider", label, groups: true });

const hiring: NavModule = {
  key: "hiring",
  label: "Hiring",
  href: "/dashboard/recruitment/jobs",
  icon: BriefcaseIcon,
  permissions: [LOGIN, "jobs.manage"],
  unlisted: ["/dashboard/recruitment/checklist"],
  children: [
    // In the order hiring happens: the job, its candidates, interviews, the offer.
    link("Jobs", "/dashboard/recruitment/jobs", "jobs.manage"),
    link("Talent pool", "/dashboard/recruitment/candidates", "jobs.manage"),
    link("Calendar", "/dashboard/recruitment/interviews", "jobs.manage"),
    link("Offers", "/dashboard/recruitment/offers", "jobs.manage"),
    grouped("Settings"),
    link("Pipeline", "/dashboard/recruitment/pipelines", "jobs.manage"),
    link("Scorecards", "/dashboard/recruitment/scorecards", "jobs.manage"),
    link("Email templates", "/dashboard/recruitment/email-templates", "jobs.manage"),
    link("Offer templates", "/dashboard/recruitment/offer-templates", "jobs.manage"),
  ],
};

const staff: NavModule = {
  key: "staff",
  label: "Staff",
  href: "/dashboard/employees",
  icon: UsersIcon,
  permissions: [LOGIN, "employees.manage"],
  unlisted: ["/dashboard/employees/checklist"],
  children: [
    // Everyone first, then joining and leaving, then how people are grouped.
    link("Employees", "/dashboard/employees", "employees.manage"),
    link("Onboarding", "/dashboard/employees/onboarding", "employees.manage"),
    link("Offboarding", "/dashboard/employees/offboarding", "employees.manage"),
    link("Teams", "/dashboard/employees/groups", "employees.manage"),
    link("Org chart", "/dashboard/company/org-chart", "employees.manage"),
    // The company's structure is set up once, so it sits with the settings.
    grouped("Settings"),
    link("Departments", "/dashboard/company/departments", "employees.manage"),
    link("Offices", "/dashboard/company/offices", "employees.manage"),
    link("Job roles", "/dashboard/company/job-roles", "employees.manage"),
    link("Onboarding templates", "/dashboard/employees/onboarding-templates", "employees.manage"),
    link("Offboarding process", "/dashboard/employees/offboarding-process", "employees.manage"),
  ],
};

const performance: NavModule = {
  key: "performance",
  label: "Performance",
  href: "/dashboard/performance",
  icon: TargetIcon,
  permissions: [LOGIN, "performance.reviews.read"],
  unlisted: ["/dashboard/performance/checklist"],
  children: [
    link("Overview", "/dashboard/performance", "performance.reviews.read"),
    // Through the cycle: what's aimed for, the work towards it, the
    // conversations along the way, then the reviews at the end.
    link("Objectives", "/dashboard/performance/objectives", "performance.goals.read"),
    link("Tasks", "/dashboard/performance/goals", "performance.goals.read"),
    link("KPIs", "/dashboard/performance/kpis", "performance.goals.read"),
    link("1-on-1s", "/dashboard/performance/one-on-ones", "performance.goals.read"),
    link("360° feedback", "/dashboard/performance/feedback", "performance.reviews.read"),
    link("Appraisals", "/dashboard/performance/reviews", "performance.reviews.read_team"),
    link("Calibration", "/dashboard/performance/calibration", "performance.reviews.read_team"),
    // In the order the setup guide takes them.
    grouped("Settings"),
    link("General settings", "/dashboard/performance/settings", "performance.reviews.manage_all"),
    link("Values & competencies", "/dashboard/performance/settings/competency", "performance.reviews.manage_all"),
    link("Templates", "/dashboard/performance/settings/templates", "performance.reviews.manage_all"),
    link("Task policies", "/dashboard/performance/settings/goals-policy", "performance.reviews.manage_all"),
    link("Feedback settings", "/dashboard/performance/settings/feedback", "performance.reviews.manage_all"),
  ],
};

const attendance: NavModule = {
  key: "attendance",
  label: "Attendance",
  href: "/dashboard/attendance",
  icon: ClockIcon,
  permissions: [LOGIN, "attendance.manage"],
  unlisted: ["/dashboard/attendance/checklist"],
  children: [
    link("Timesheet", "/dashboard/attendance", "attendance.manage"),
    link("Rota", "/dashboard/attendance/rota-shifts", "attendance.manage"),
    grouped("Settings"),
    link("Attendance settings", "/dashboard/attendance/settings", "attendance.settings"),
    link("Shift management", "/dashboard/attendance/settings/shift-management", "attendance.settings"),
  ],
};

const leave: NavModule = {
  key: "leave",
  label: "Leave",
  href: "/dashboard/leave",
  icon: CalendarIcon,
  permissions: [LOGIN, "leave.request.read_all"],
  unlisted: ["/dashboard/leave/checklist"],
  children: [
    link("Leave management", "/dashboard/leave", "leave.reports"),
    link("Calendar", "/dashboard/leave/calendar", "leave.reports"),
    // Days off and days you can't take off: part of running leave, not settings.
    link("Holidays", "/dashboard/leave/holidays"),
    link("Blocked days", "/dashboard/leave/blocked-days", "leave.blocked_days.manage"),
    link("Reserved days", "/dashboard/leave/reserved-days", "reserved_days.manage"),
    grouped("Settings"),
    link("Leave settings", "/dashboard/leave/settings"),
    link("Leave types & policies", "/dashboard/leave/settings/types-policies"),
  ],
};

const payroll: NavModule = {
  key: "payroll",
  label: "Payroll",
  href: "/dashboard/payroll/overview",
  icon: WalletIcon,
  permissions: [LOGIN, "payroll.run.calculate"],
  unlisted: ["/dashboard/payroll/checklist"],
  children: [
    link("Overview", "/dashboard/payroll/overview", "payroll.run.calculate"),
    // A run, then the taxes and pensions it creates, then advances between runs.
    link("Run payroll", "/dashboard/payroll", "payroll.run.calculate"),
    link("Remittances", "/dashboard/payroll/taxes", "payroll.run.calculate"),
    link("Salary advance", "/dashboard/payroll/salary-advance", "payroll.run.calculate"),
    link("Payroll history", "/dashboard/payroll/history", "payroll.run.calculate"),
    grouped("Settings"),
    link("General settings", "/dashboard/payroll/settings", "payroll.run.calculate"),
    link("Pay schedules", "/dashboard/payroll/settings/pay-schedules", "payroll.run.calculate"),
    link("Pay groups", "/dashboard/payroll/settings/pay-groups", "payroll.run.calculate"),
    link("Pay adjustments", "/dashboard/payroll/settings/adjustments", "payroll.run.calculate"),
    link("Cost centers", "/dashboard/payroll/settings/cost-centers", "payroll.run.calculate"),
  ],
};

/**
 * The feed and what makes it: shoutouts, celebrations and the company's
 * values. Reported chat messages are HR's to look at here.
 */
const culture: NavModule = {
  key: "culture",
  label: "Culture",
  href: "/dashboard/announcement",
  icon: HeartIcon,
  permissions: [LOGIN, "announcements.read"],
  children: [
    link("Feed", "/dashboard/announcement", "announcements.read"),
    link("Shoutouts", "/dashboard/announcement/shoutouts", "announcements.read"),
    link("Celebrations", "/dashboard/announcement/celebrations", "announcements.read"),
    grouped("Settings"),
    link("Feed and values", "/dashboard/settings/announcements", "announcements.manage", "company.manage"),
    link("Reported messages", "/dashboard/culture/reported-messages", "announcements.manage", "company.manage"),
  ],
};

const expenses: NavModule = {
  key: "expenses",
  label: "Reimbursements",
  href: "/dashboard/expenses",
  icon: ReceiptIcon,
  permissions: [LOGIN, "expenses.manage"],
};

const benefits: NavModule = {
  key: "benefits",
  label: "Benefits",
  href: "/dashboard/benefits",
  icon: GiftIcon,
  permissions: [LOGIN, "benefit_plans.manage"],
};

const assets: NavModule = {
  key: "assets",
  label: "Assets",
  href: "/dashboard/assets",
  icon: BoxIcon,
  permissions: [LOGIN, "assets.manage"],
  children: [
    link("Assets management", "/dashboard/assets", "assets.manage"),
    link("Requests", "/dashboard/assets/requests", "assets.manage"),
    link("Health", "/dashboard/assets/reports", "assets.manage"),
    // Who approves asset requests is in Settings, with Reimbursement approvals.
  ],
};

const documents: NavModule = {
  key: "documents",
  label: "Documents",
  href: "/dashboard/documents",
  icon: FolderIcon,
  permissions: [LOGIN, "payroll.reports.read"],
};

/** Every report, in one place (features/reports/config/catalog.ts). */
const reports: NavModule = {
  key: "reports",
  label: "Reports",
  href: REPORTS_HOME,
  icon: ChartIcon,
  permissions: [LOGIN],
  anyPermissions: ANY_REPORT_PERMISSIONS,
};

/**
 * The dashboard's areas, top to bottom in the rail, in three bands with a
 * line between them:
 *
 * - Yours, whoever you are: Home, Messages, Approvals, and My HR (added
 *   after Approvals in app-nav.ts). Approvals holds requests from every
 *   module, so it belongs to none of them.
 * - The company's, in the order an employee meets them: People (with My
 *   team at the top for managers), Hiring, Time, Pay, Growth, then Culture
 *   and Company, which run alongside every step.
 * - Reports, then Settings (full admins, added by the rail).
 *
 * An area opens a panel of its modules' pages; one with a single page of its
 * own (Home, Messages, Approvals, Reports) is a plain link.
 */
export const ADMIN_NAV: readonly NavArea[] = [
  {
    key: "home",
    label: "Home",
    icon: GridIcon,
    band: "you",
    modules: [
      { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: GridIcon, permissions: [LOGIN] },
    ],
  },
  {
    key: "messages",
    label: "Messages",
    icon: MessageIcon,
    band: "you",
    modules: [
      {
        // Staff chat, private to the people in each conversation.
        key: "messages",
        label: "Messages",
        href: "/dashboard/messages",
        icon: MessageIcon,
        permissions: [LOGIN],
        badge: "messages",
      },
    ],
  },
  {
    // With what's waiting on its icon; only for people who approve something.
    key: "approvals",
    label: "Approvals",
    icon: InboxIcon,
    band: "you",
    modules: [
      {
        key: "approvals",
        label: "Approvals",
        href: "/dashboard/approvals",
        icon: InboxIcon,
        permissions: [LOGIN],
        badge: "approvals",
      },
    ],
  },
  {
    // Opens on Employees; My team is there only for people with reports.
    key: "people",
    label: "People",
    icon: UsersIcon,
    band: "company",
    modules: [
      {
        key: "team",
        label: "My team",
        href: "/dashboard/team",
        icon: UsersIcon,
        permissions: [LOGIN],
        badge: "team",
      },
      staff,
    ],
  },
  { key: "hiring", label: "Hiring", icon: BriefcaseIcon, band: "company", modules: [hiring] },
  { key: "time", label: "Time", icon: ClockIcon, band: "company", modules: [attendance, leave] },
  { key: "pay", label: "Pay", icon: WalletIcon, band: "company", modules: [payroll, expenses, benefits] },
  // E-learning joins Performance here.
  { key: "growth", label: "Growth", icon: TrendingUpIcon, band: "company", modules: [performance] },
  { key: "culture", label: "Culture", icon: HeartIcon, band: "company", modules: [culture] },
  { key: "company", label: "Company", icon: BuildingIcon, band: "company", modules: [assets, documents] },
  { key: "reports", label: "Reports", icon: ChartIcon, band: "admin", modules: [reports] },
];

/** Account pages, reached from the avatar menu and the command menu. */
export const ACCOUNT_LINKS = [
  { label: "Profile", href: "/dashboard/settings/profile" },
  { label: "Company", href: "/dashboard/settings/organization" },
  { label: "Users", href: "/dashboard/settings/access-control" },
] as const;

/** Shown to managers and above: anyone who can see billing (billing.read). */
export const BILLING_LINK = { label: "Billing and plan", href: "/dashboard/settings/billing" } as const;

/** Roles that see admin-only chrome (settings, account pages, payroll on home). */
export const FULL_ADMIN_ROLES = ["admin", "super_admin", "hr_manager"] as const;
