import {
  ANY_REPORT_PERMISSIONS,
  REPORTS_HOME,
  REPORT_AREAS,
  reportAreaHref,
  reportAreaPermissions,
} from "@/features/reports/config/catalog";
import {
  BoxIcon,
  BriefcaseIcon,
  CalendarIcon,
  ChartIcon,
  ClockIcon,
  FolderIcon,
  GiftIcon,
  GraduationCapIcon,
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

import {
  CULTURE_SETTINGS,
  DOCUMENTS_SETTINGS,
  HIRING_SETTINGS,
  ORG_SETTINGS,
  PAY_SETTINGS,
  PERFORMANCE_SETTINGS,
  TIME_SETTINGS,
  type ModuleSettings,
} from "./settings-nav";

export { FULL_ADMIN_ROLES } from "./settings-nav";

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
  /** A page made of tabs (Structure): each is in the search. */
  tabs?: readonly { key: string; label: string; href: string }[];
};

/**
 * Starts a new group in a module's menu, optionally under a small heading.
 * With `groups`, the portal's list shows the links after it indented under
 * the heading. The dashboard's panels hold pages only: settings are in
 * settings-nav.ts.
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
  /** No heading over its pages in a panel of several modules (People's staff pages). */
  untitled?: boolean;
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
  /**
   * The area's one settings page, linked at the foot of its panel for
   * admins and HR (settings-nav.ts).
   */
  settings?: ModuleSettings | null;
};

/** An area of the dashboard: one icon in the rail, and the panel of pages it opens. */
export type NavArea = NavSection & {
  key: string;
  label: string;
  icon: IconComponent;
  /** Its group in the rail: a line parts one group from the next. */
  band: NavBand;
  /** An icon in the top bar instead of the rail (Messages), with its count. */
  topBar?: boolean;
};

/** Yours; the organisation and its time; hiring and growing people; pay; things you look up. */
export type NavBand = "you" | "org" | "talent" | "pay" | "reports";

const LOGIN = "dashboard.login";

const link = (
  label: string,
  href: string,
  ...permissions: string[]
): NavLink => ({ kind: "link", label, href, permissions: [LOGIN, ...permissions] });

/** People › Structure: Departments, Teams, Offices and Job roles, as tabs of one page. */
export const STRUCTURE_TABS = [
  { key: "departments", label: "Departments", href: "/dashboard/org/structure/departments" },
  { key: "teams", label: "Teams", href: "/dashboard/org/structure/teams" },
  { key: "offices", label: "Offices", href: "/dashboard/org/structure/offices" },
  { key: "job-roles", label: "Job roles", href: "/dashboard/org/structure/job-roles" },
] as const;

/** A settings page's tabs: pages of the module that keep you in its area, with none marked. */
const settingsPages = (settings: ModuleSettings) => settings.tabs.map((tab) => tab.href);

const hiring: NavModule = {
  key: "hiring",
  label: "Hiring",
  href: "/dashboard/recruitment/jobs",
  icon: BriefcaseIcon,
  permissions: [LOGIN, "jobs.manage"],
  unlisted: ["/dashboard/recruitment/checklist", ...settingsPages(HIRING_SETTINGS)],
  children: [
    // In the order hiring happens: the job, its candidates, interviews, the offer.
    link("Jobs", "/dashboard/recruitment/jobs", "jobs.manage"),
    link("Talent pool", "/dashboard/recruitment/candidates", "jobs.manage"),
    link("Calendar", "/dashboard/recruitment/interviews", "jobs.manage"),
    link("Offers", "/dashboard/recruitment/offers", "jobs.manage"),
  ],
};

const staff: NavModule = {
  key: "staff",
  // People's own pages; untitled in its panel.
  label: "People",
  href: "/dashboard/employees",
  icon: UsersIcon,
  permissions: [LOGIN, "employees.manage"],
  unlisted: ["/dashboard/employees/checklist", ...settingsPages(ORG_SETTINGS)],
  untitled: true,
  children: [
    // Everyone first, then joining and leaving, then how people are grouped.
    link("Employees", "/dashboard/employees", "employees.manage"),
    link("Onboarding", "/dashboard/employees/onboarding", "employees.manage"),
    link("Offboarding", "/dashboard/employees/offboarding", "employees.manage"),
    // Departments, Teams and Offices, as tabs.
    { ...link("Structure", "/dashboard/org/structure", "employees.manage"), tabs: STRUCTURE_TABS },
    link("Org chart", "/dashboard/org/org-chart", "employees.manage"),
  ],
};

const performance: NavModule = {
  key: "performance",
  label: "Growth",
  href: "/dashboard/performance",
  icon: TargetIcon,
  permissions: [LOGIN, "performance.reviews.read"],
  unlisted: ["/dashboard/performance/checklist", ...settingsPages(PERFORMANCE_SETTINGS)],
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
  ],
};

const attendance: NavModule = {
  key: "attendance",
  label: "Attendance",
  href: "/dashboard/attendance",
  icon: ClockIcon,
  permissions: [LOGIN, "attendance.manage"],
  unlisted: ["/dashboard/attendance/checklist", ...settingsPages(TIME_SETTINGS)],
  children: [
    link("Timesheet", "/dashboard/attendance", "attendance.manage"),
    link("Rota", "/dashboard/attendance/rota-shifts", "attendance.manage"),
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
  ],
};

const payroll: NavModule = {
  key: "payroll",
  label: "Payroll",
  href: "/dashboard/payroll/overview",
  icon: WalletIcon,
  permissions: [LOGIN, "payroll.run.calculate"],
  unlisted: ["/dashboard/payroll/checklist", ...settingsPages(PAY_SETTINGS)],
  untitled: true,
  children: [
    link("Overview", "/dashboard/payroll/overview", "payroll.run.calculate"),
    // A run, then the taxes and pensions it creates, then advances between runs.
    link("Run payroll", "/dashboard/payroll", "payroll.run.calculate"),
    link("Remittances", "/dashboard/payroll/taxes", "payroll.run.calculate"),
    link("Salary advance", "/dashboard/payroll/salary-advance", "payroll.run.calculate"),
    link("Payroll history", "/dashboard/payroll/history", "payroll.run.calculate"),
  ],
};

/**
 * The feed and what makes it: shoutouts and celebrations. Reported chat
 * messages are a queue HR works through, so a page, for HR only.
 */
const culture: NavModule = {
  key: "culture",
  label: "Culture",
  href: "/dashboard/announcement",
  icon: HeartIcon,
  permissions: [LOGIN, "announcements.read"],
  unlisted: settingsPages(CULTURE_SETTINGS),
  children: [
    link("Feed", "/dashboard/announcement", "announcements.read"),
    link("Shoutouts", "/dashboard/announcement/shoutouts", "announcements.read"),
    link("Celebrations", "/dashboard/announcement/celebrations", "announcements.read"),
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
    // Who approves asset requests is a tab of People settings.
  ],
};

const documents: NavModule = {
  key: "documents",
  label: "Docs",
  href: "/dashboard/documents",
  icon: FolderIcon,
  permissions: [LOGIN, "payroll.reports.read"],
  unlisted: settingsPages(DOCUMENTS_SETTINGS),
};

/**
 * Courses made by Centa: assigning them and who has finished. Taking your own
 * is in My HR (My learning).
 */
const learning: NavModule = {
  key: "learning",
  label: "Learn",
  href: "/dashboard/learning",
  icon: GraduationCapIcon,
  permissions: [LOGIN, "learning.manage"],
};

/**
 * Every report, in one place (features/reports/config/catalog.ts): all of
 * them, then a page per area. The panel's search looks through them too.
 */
const reports: NavModule = {
  key: "reports",
  label: "Reports",
  href: REPORTS_HOME,
  icon: ChartIcon,
  permissions: [LOGIN],
  anyPermissions: ANY_REPORT_PERMISSIONS,
  children: [
    link("All", REPORTS_HOME),
    ...REPORT_AREAS.map((area) => link(area.label, reportAreaHref(area.key), ...reportAreaPermissions(area.key))),
  ],
};

/**
 * The dashboard's areas, top to bottom in the rail, with a line between
 * groups:
 *
 * - Yours: Home (the dashboard, Approvals, My team and Culture), then My HR
 *   (added in app-nav.ts). Messages is yours too, in the top bar.
 * - The organisation and its time: People (staff, structure and assets), Time.
 * - Hiring and growing people: Hiring, Growth (performance: its routes are
 *   still /dashboard/performance), Learn.
 * - Pay, on its own.
 * - Things you look up: Docs, Reports, then Settings (admins and HR).
 *
 * Panels hold pages only. Each area's settings are one page with tabs
 * (settings-nav.ts), linked at the foot of its panel for admins and HR. An
 * area with one page and nothing under it (Docs, Learn) is a plain link:
 * Docs' settings open from Settings › Modules, and Learn has none.
 */
export const ADMIN_NAV: readonly NavArea[] = [
  {
    key: "home",
    label: "Home",
    icon: GridIcon,
   
    band: "you",
    settings: CULTURE_SETTINGS,
    modules: [
      { key: "dashboard", label: "Dashboard", href: "/dashboard", icon: GridIcon, permissions: [LOGIN] },
      {
        // With what's waiting; only for people who approve something.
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
      culture,
    ],
  },
  {
    key: "messages",
    label: "Messages",
    icon: MessageIcon,
    band: "you",
    topBar: true,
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
  { key: "org", label: "People", icon: UsersIcon, band: "org", settings: ORG_SETTINGS, modules: [staff, assets] },
  {
    key: "time",
    label: "Time",
    icon: ClockIcon,
   
    band: "org",
    settings: TIME_SETTINGS,
    modules: [attendance, leave],
  },
  { key: "hiring", label: "Hiring", icon: BriefcaseIcon, band: "talent", settings: HIRING_SETTINGS, modules: [hiring] },
  {
    key: "performance",
    label: "Growth",
    icon: TrendingUpIcon,
   
    band: "talent",
    settings: PERFORMANCE_SETTINGS,
    modules: [performance],
  },
  // One page each, so plain links; Docs' settings open from Settings › Modules.
  {
    key: "learning",
    label: "Learn",
    icon: GraduationCapIcon,
   
    band: "talent",
    modules: [learning],
  },
  {
    key: "pay",
    label: "Pay",
    icon: WalletIcon,
   
    band: "pay",
    settings: PAY_SETTINGS,
    modules: [payroll, expenses, benefits],
  },
  { key: "documents", label: "Docs", icon: FolderIcon, band: "reports", settings: DOCUMENTS_SETTINGS, modules: [documents] },
  { key: "reports", label: "Reports", icon: ChartIcon, band: "reports", modules: [reports] },
];

/** Account pages, reached from the avatar menu and the command menu. */
export const ACCOUNT_LINKS = [
  { label: "Profile", href: "/dashboard/settings/profile" },
  { label: "Company profile", href: "/dashboard/settings/organization" },
  { label: "Roles & permissions", href: "/dashboard/settings/access-control" },
] as const;

/** Shown to managers and above: anyone who can see billing (billing.read). */
export const BILLING_LINK = { label: "Billing and plan", href: "/dashboard/settings/billing" } as const;
