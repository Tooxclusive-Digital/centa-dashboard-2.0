import {
  BoxIcon,
  BriefcaseIcon,
  CalendarIcon,
  ClockIcon,
  FolderIcon,
  GiftIcon,
  GridIcon,
  InboxIcon,
  ReceiptIcon,
  TargetIcon,
  UsersIcon,
  WalletIcon,
  type IconComponent,
} from "@/shared/ui/icons";

/**
 * Admin navigation. Links and permissions mirror the previous sidebar config
 * one-to-one; every item also needs "dashboard.login".
 * Permissions are ALL-of (see shared/utils/has-permission).
 */

/** Keys of `session.checklist` — a module's "Setup checklist" link hides once done. */
export type ChecklistKey =
  | "staff"
  | "payroll"
  | "performance"
  | "hiring"
  | "attendance"
  | "leave";

export type NavLink = {
  kind: "link";
  label: string;
  href: string;
  permissions: readonly string[];
  /** Shown beside the label in the menu; else the label's icon in nav-icons. */
  icon?: IconComponent;
  /** Marks the module's setup-checklist link. */
  isChecklist?: boolean;
};

/** Starts a new group in a module's menu, optionally under a small heading. */
export type NavDivider = { kind: "divider"; label?: string };

export type NavChild = NavLink | NavDivider;

export type NavModule = {
  key: string;
  label: string;
  /** Landing page (command menu, and the module's own link). */
  href: string;
  icon: IconComponent;
  permissions: readonly string[];
  checklistKey?: ChecklistKey;
  children?: readonly NavChild[];
  /** Shown only to people it applies to. "approvals" also carries a live count. */
  badge?: "approvals" | "team";
};

export type NavSection = {
  /** Small uppercase heading; omitted for the top (Dashboard) group. */
  label?: string;
  modules: readonly NavModule[];
};

const LOGIN = "dashboard.login";

const link = (
  label: string,
  href: string,
  ...permissions: string[]
): NavLink => ({ kind: "link", label, href, permissions: [LOGIN, ...permissions] });

const checklist = (href: string, ...permissions: string[]): NavLink => ({
  ...link("Setup checklist", href, ...permissions),
  isChecklist: true,
});

const divider: NavDivider = { kind: "divider" };
const group = (label: string): NavDivider => ({ kind: "divider", label });

const hiring: NavModule = {
  key: "hiring",
  label: "Hiring",
  href: "/dashboard/recruitment/jobs",
  icon: BriefcaseIcon,
  permissions: [LOGIN, "jobs.manage"],
  checklistKey: "hiring",
  children: [
    checklist("/dashboard/recruitment/checklist", "jobs.manage"),
    link("Jobs", "/dashboard/recruitment/jobs", "jobs.manage"),
    link("Calendar", "/dashboard/recruitment/interviews", "jobs.manage"),
    link("Talent pool", "/dashboard/recruitment/candidates", "jobs.manage"),
    link("Offers", "/dashboard/recruitment/offers", "jobs.manage"),
    group("Settings"),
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
  checklistKey: "staff",
  children: [
    checklist("/dashboard/employees/checklist", "employees.manage"),
    link("Onboarding", "/dashboard/employees/onboarding", "employees.manage"),
    link("Employees", "/dashboard/employees", "employees.manage"),
    link("Teams", "/dashboard/employees/groups", "employees.manage"),
    link("Offboarding", "/dashboard/employees/offboarding", "employees.manage"),
    group("Company"),
    link("Offices", "/dashboard/company/offices", "employees.manage"),
    link("Departments", "/dashboard/company/departments", "employees.manage"),
    link("Job roles", "/dashboard/company/job-roles", "employees.manage"),
    link("Org chart", "/dashboard/company/org-chart", "employees.manage"),
    group("Settings"),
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
  checklistKey: "performance",
  children: [
    checklist("/dashboard/performance/checklist", "performance.reviews.read"),
    link("Overview", "/dashboard/performance", "performance.reviews.read"),
    link("Appraisals", "/dashboard/performance/reviews", "performance.reviews.read_team"),
    link("Tasks", "/dashboard/performance/goals", "performance.goals.read"),
    link("Objectives", "/dashboard/performance/objectives", "performance.goals.read"),
    link("One-to-ones", "/dashboard/performance/one-on-ones", "performance.goals.read"),
    link("Calibration", "/dashboard/performance/calibration", "performance.reviews.read_team"),
    link("360° feedback", "/dashboard/performance/feedback", "performance.reviews.read"),
    group("Settings"),
    link("General settings", "/dashboard/performance/settings", "performance.reviews.manage_all"),
    link("Task policies", "/dashboard/performance/settings/goals-policy", "performance.reviews.manage_all"),
    link("Feedback settings", "/dashboard/performance/settings/feedback", "performance.reviews.manage_all"),
    link("Templates", "/dashboard/performance/settings/templates", "performance.reviews.manage_all"),
    link("Values & competencies", "/dashboard/performance/settings/competency", "performance.reviews.manage_all"),
    divider,
    link("Reports", "/dashboard/performance/reports", "performance.reviews.read"),
  ],
};

const attendance: NavModule = {
  key: "attendance",
  label: "Attendance",
  href: "/dashboard/attendance",
  icon: ClockIcon,
  permissions: [LOGIN, "attendance.manage"],
  checklistKey: "attendance",
  children: [
    checklist("/dashboard/attendance/checklist", "attendance.manage"),
    link("Timesheet", "/dashboard/attendance", "attendance.manage"),
    link("Rota", "/dashboard/attendance/rota-shifts", "attendance.manage"),
    group("Settings"),
    link("Attendance settings", "/dashboard/attendance/settings", "attendance.settings"),
    link("Shift management", "/dashboard/attendance/settings/shift-management", "attendance.settings"),
    group("Reports"),
    link("Attendance summary", "/dashboard/attendance/reports/attendance-summary", "attendance.settings"),
    link("Shift reports", "/dashboard/attendance/reports/shift-reports", "attendance.settings"),
    link("Department summary", "/dashboard/attendance/reports/department-summary", "attendance.settings"),
  ],
};

const leave: NavModule = {
  key: "leave",
  label: "Leave",
  href: "/dashboard/leave",
  icon: CalendarIcon,
  permissions: [LOGIN, "leave.request.read_all"],
  checklistKey: "leave",
  children: [
    checklist("/dashboard/leave/checklist", "leave.request.read_all"),
    link("Leave management", "/dashboard/leave", "leave.reports"),
    link("Calendar", "/dashboard/leave/calendar", "leave.reports"),
    group("Settings"),
    link("Leave settings", "/dashboard/leave/settings"),
    link("Leave types & policies", "/dashboard/leave/settings/types-policies"),
    link("Blocked days", "/dashboard/leave/settings/blocked-days", "leave.blocked_days.manage"),
    link("Reserved days", "/dashboard/leave/settings/reserved-days", "reserved_days.manage"),
    link("Holidays", "/dashboard/leave/settings/holidays"),
    group("Reports"),
    link("Leave utilization", "/dashboard/leave/reports/leave-utilization"),
    link("Leave balance", "/dashboard/leave/reports/leave-balance"),
  ],
};

const payroll: NavModule = {
  key: "payroll",
  label: "Payroll",
  href: "/dashboard/payroll/overview",
  icon: WalletIcon,
  permissions: [LOGIN, "payroll.run.calculate"],
  checklistKey: "payroll",
  children: [
    checklist("/dashboard/payroll/checklist", "payroll.run.calculate"),
    link("Overview", "/dashboard/payroll/overview", "payroll.run.calculate"),
    link("Run payroll", "/dashboard/payroll", "payroll.run.calculate"),
    link("Salary advance", "/dashboard/payroll/salary-advance", "payroll.run.calculate"),
    link("Remittances", "/dashboard/payroll/taxes", "payroll.run.calculate"),
    group("Settings"),
    link("General settings", "/dashboard/payroll/settings", "payroll.run.calculate"),
    link("Pay schedules", "/dashboard/payroll/settings/pay-schedules", "payroll.run.calculate"),
    link("Pay groups", "/dashboard/payroll/settings/pay-groups", "payroll.run.calculate"),
    link("Pay adjustments", "/dashboard/payroll/settings/adjustments", "payroll.run.calculate"),
    link("Cost centers", "/dashboard/payroll/settings/cost-centers", "payroll.run.calculate"),
    divider,
    link("Reports", "/dashboard/payroll/reports", "payroll.run.calculate"),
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
    divider,
    link("Settings", "/dashboard/assets/settings", "assets.manage"),
  ],
};

const documents: NavModule = {
  key: "documents",
  label: "Documents",
  href: "/dashboard/documents",
  icon: FolderIcon,
  permissions: [LOGIN, "payroll.reports.read"],
};

export const ADMIN_NAV: readonly NavSection[] = [
  {
    modules: [
      {
        key: "dashboard",
        label: "Dashboard",
        href: "/dashboard",
        icon: GridIcon,
        permissions: [LOGIN],
      },
      {
        key: "approvals",
        label: "Approvals",
        href: "/dashboard/approvals",
        icon: InboxIcon,
        permissions: [LOGIN],
        badge: "approvals",
      },
      {
        key: "team",
        label: "My team",
        href: "/dashboard/team",
        icon: UsersIcon,
        permissions: [LOGIN],
        badge: "team",
      },
    ],
  },
  { label: "People", modules: [hiring, staff, performance] },
  { label: "Time", modules: [attendance, leave] },
  { label: "Pay", modules: [payroll, expenses, benefits] },
  { label: "Company", modules: [assets, documents] },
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
