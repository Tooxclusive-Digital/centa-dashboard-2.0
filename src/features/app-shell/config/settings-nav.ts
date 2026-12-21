/**
 * Every settings page in the dashboard: one per module, with tabs, and the
 * company-wide ones in Settings. Plain data, without icons, so the server's
 * proxy (src/proxy.ts) can read it as well as the menu: the rail's panels
 * (the link at the foot of each), Settings › Modules and the search all
 * come from here.
 *
 * A setting is set up once by an admin and decides how a module behaves
 * (templates, policies, pipelines, lists of options). Anything people work
 * in, or a record about people, is a page and lives in the module's panel.
 */

const LOGIN = "dashboard.login";

/** Admins, super admins and HR managers: the only roles that see settings. */
export const FULL_ADMIN_ROLES = ["admin", "super_admin", "hr_manager"] as const;

/** Whether a session's role is one of the admin and HR roles. */
export function isFullAdminRole(role: unknown): boolean {
  const roles = Array.isArray(role) ? role : [role];
  return roles.some(
    (r) =>
      typeof r === "string" &&
      (FULL_ADMIN_ROLES as readonly string[]).includes(r.trim().toLowerCase()),
  );
}

export type SettingsTab = {
  key: string;
  label: string;
  href: string;
  /** Needed besides the page's own, all of them. */
  permissions?: readonly string[];
  /** Extra words the search matches. */
  keywords?: string;
  /** Not built yet: the tab shows "Coming soon". */
  soon?: boolean;
};

/** One module's settings page: a tab per part, admins and HR only. */
export type ModuleSettings = {
  key: string;
  /** The module's name, as in the rail: "Growth" in "Growth settings". */
  module: string;
  /** Where the breadcrumb's module name goes back to. */
  moduleHref: string;
  /** What the settings are for, on the card in Settings › Modules. */
  description: string;
  /** Needed to open the page at all, all of them. */
  permissions: readonly string[];
  tabs: readonly SettingsTab[];
};

export const CULTURE_SETTINGS: ModuleSettings = {
  key: "culture",
  module: "Culture",
  moduleHref: "/dashboard/announcement",
  description: "What the feed posts by itself, shoutouts and the company's values.",
  permissions: [LOGIN, "announcements.manage", "company.manage"],
  tabs: [
    {
      key: "posts",
      label: "Automatic posts",
      href: "/dashboard/culture/settings/posts",
      keywords: "birthdays anniversaries new starters welcomes celebrations feed",
    },
    { key: "shoutouts", label: "Shoutouts", href: "/dashboard/culture/settings/shoutouts", keywords: "praise thanks" },
    { key: "values", label: "Company values", href: "/dashboard/culture/settings/values", keywords: "values shoutouts" },
  ],
};

export const ORG_SETTINGS: ModuleSettings = {
  key: "org",
  module: "People",
  moduleHref: "/dashboard/employees",
  description: "Onboarding and offboarding, and who approves asset requests.",
  permissions: [LOGIN],
  tabs: [
    {
      key: "onboarding-templates",
      label: "Onboarding templates",
      href: "/dashboard/org/settings/onboarding-templates",
      permissions: ["employees.manage"],
      keywords: "checklist new starter",
    },
    {
      key: "offboarding-process",
      label: "Offboarding process",
      href: "/dashboard/org/settings/offboarding-process",
      permissions: ["employees.manage"],
      keywords: "leavers exit checklist",
    },
    {
      key: "asset-approvals",
      label: "Asset approvals",
      href: "/dashboard/org/settings/asset-approvals",
      keywords: "assets requests approvers equipment",
    },
  ],
};

export const DOCUMENTS_SETTINGS: ModuleSettings = {
  key: "documents",
  module: "Docs",
  moduleHref: "/dashboard/documents",
  description: "Folders, who can see them, and e-signatures.",
  permissions: [LOGIN],
  tabs: [
    { key: "folders", label: "Folders", href: "/dashboard/documents/settings/folders", soon: true },
    { key: "access", label: "Access", href: "/dashboard/documents/settings/access", soon: true },
    { key: "e-signature", label: "E-signature", href: "/dashboard/documents/settings/e-signature", soon: true },
  ],
};

export const HIRING_SETTINGS: ModuleSettings = {
  key: "hiring",
  module: "Hiring",
  moduleHref: "/dashboard/recruitment/jobs",
  description: "Pipeline stages, scorecards, and the emails and offers you send.",
  permissions: [LOGIN, "jobs.manage"],
  tabs: [
    { key: "pipeline", label: "Pipeline", href: "/dashboard/recruitment/settings/pipeline", keywords: "stages recruitment" },
    { key: "scorecards", label: "Scorecards", href: "/dashboard/recruitment/settings/scorecards", keywords: "interview" },
    {
      key: "email-templates",
      label: "Email templates",
      href: "/dashboard/recruitment/settings/email-templates",
      keywords: "candidates",
    },
    {
      key: "offer-templates",
      label: "Offer templates",
      href: "/dashboard/recruitment/settings/offer-templates",
      keywords: "offer letter",
    },
  ],
};

export const PERFORMANCE_SETTINGS: ModuleSettings = {
  key: "performance",
  module: "Growth",
  moduleHref: "/dashboard/performance",
  description: "Review cycles, what people are rated on, templates, tasks and feedback.",
  permissions: [LOGIN, "performance.reviews.manage_all"],
  tabs: [
    { key: "general", label: "General", href: "/dashboard/performance/settings", keywords: "review cycles ratings" },
    {
      key: "competency",
      label: "Values & competencies",
      href: "/dashboard/performance/settings/competency",
      keywords: "competencies",
    },
    { key: "templates", label: "Templates", href: "/dashboard/performance/settings/templates", keywords: "review questions" },
    {
      key: "task-policies",
      label: "Task policies",
      href: "/dashboard/performance/settings/goals-policy",
      keywords: "goals",
    },
    {
      key: "feedback",
      label: "Feedback",
      href: "/dashboard/performance/settings/feedback",
      keywords: "360 anonymous peer",
    },
  ],
};

export const LEARNING_SETTINGS: ModuleSettings = {
  key: "learning",
  module: "Learn",
  moduleHref: "/dashboard/learning",
  description: "Courses, the training everyone must do, and certificates.",
  permissions: [LOGIN],
  tabs: [
    {
      key: "course-catalogue",
      label: "Course catalogue",
      href: "/dashboard/learning/settings/course-catalogue",
      soon: true,
    },
    {
      key: "mandatory-training",
      label: "Mandatory training",
      href: "/dashboard/learning/settings/mandatory-training",
      soon: true,
    },
    { key: "certificates", label: "Certificates", href: "/dashboard/learning/settings/certificates", soon: true },
  ],
};

export const TIME_SETTINGS: ModuleSettings = {
  key: "time",
  module: "Time",
  moduleHref: "/dashboard/attendance",
  description: "Clocking in, shifts, and leave types and policies.",
  permissions: [LOGIN],
  tabs: [
    {
      key: "attendance",
      label: "Attendance",
      href: "/dashboard/time/settings/attendance",
      permissions: ["attendance.settings"],
      keywords: "clock in timesheet",
    },
    {
      key: "shifts",
      label: "Shifts",
      href: "/dashboard/time/settings/shifts",
      permissions: ["attendance.settings"],
      keywords: "shift management rota",
    },
    { key: "leave", label: "Leave", href: "/dashboard/time/settings/leave", keywords: "leave settings" },
    {
      key: "leave-types",
      label: "Leave types & policies",
      href: "/dashboard/time/settings/leave-types",
      keywords: "annual sick allowance",
    },
  ],
};

export const PAY_SETTINGS: ModuleSettings = {
  key: "pay",
  module: "Pay",
  moduleHref: "/dashboard/payroll/overview",
  description: "How payroll runs, pay schedules and groups, and who approves reimbursements.",
  permissions: [LOGIN],
  tabs: [
    {
      key: "general",
      label: "General",
      href: "/dashboard/payroll/settings",
      permissions: ["payroll.run.calculate"],
      keywords: "payroll",
    },
    {
      key: "pay-schedules",
      label: "Pay schedules",
      href: "/dashboard/payroll/settings/pay-schedules",
      permissions: ["payroll.run.calculate"],
    },
    {
      key: "pay-groups",
      label: "Pay groups",
      href: "/dashboard/payroll/settings/pay-groups",
      permissions: ["payroll.run.calculate"],
    },
    {
      key: "adjustments",
      label: "Pay adjustments",
      href: "/dashboard/payroll/settings/adjustments",
      permissions: ["payroll.run.calculate"],
      keywords: "allowances deductions",
    },
    {
      key: "cost-centers",
      label: "Cost centers",
      href: "/dashboard/payroll/settings/cost-centers",
      permissions: ["payroll.run.calculate"],
    },
    {
      key: "reimbursement-approvals",
      label: "Reimbursement approvals",
      href: "/dashboard/payroll/settings/reimbursement-approvals",
      keywords: "expenses approvers",
    },
  ],
};

/** Settings › Modules, in the rail's order. */
// In the rail's order, Culture (in Home) after People.
export const MODULE_SETTINGS: readonly ModuleSettings[] = [
  ORG_SETTINGS,
  CULTURE_SETTINGS,
  TIME_SETTINGS,
  HIRING_SETTINGS,
  PERFORMANCE_SETTINGS,
  LEARNING_SETTINGS,
  PAY_SETTINGS,
  DOCUMENTS_SETTINGS,
];

/** Settings › Company: company-wide pages. */
export type CompanySetting = {
  key: string;
  title: string;
  description: string;
  href: string;
  permissions?: readonly string[];
  /** Admins and HR only (the default); Billing goes by its permission alone. */
  anyRole?: boolean;
  /** Its pages, as tabs. */
  tabs?: readonly SettingsTab[];
  keywords?: string;
};

export const COMPANY_SETTINGS: readonly CompanySetting[] = [
  {
    key: "company-profile",
    title: "Company profile",
    description: "Legal details, logo and the company contact.",
    href: "/dashboard/settings/organization",
    keywords: "business organisation organization company details",
  },
  {
    key: "roles",
    title: "Roles & permissions",
    description: "Users, roles, two-step sign-in and what each role may do.",
    href: "/dashboard/settings/access-control",
    keywords: "team security users two-factor",
    tabs: [
      { key: "team", label: "Team & security", href: "/dashboard/settings/access-control" },
      { key: "permissions", label: "Permissions", href: "/dashboard/settings/permissions" },
    ],
  },
  {
    key: "integrations",
    title: "Integrations",
    description: "Google and Outlook calendars, Slack and calendar links.",
    href: "/dashboard/settings/integrations",
    keywords: "slack google outlook calendar",
  },
  {
    key: "billing",
    title: "Billing",
    description: "Your plan, seats and invoices.",
    href: "/dashboard/settings/billing",
    permissions: ["billing.read"],
    anyRole: true,
    keywords: "plan subscription invoices",
  },
  {
    key: "audit-logs",
    title: "Audit logs",
    description: "A record of changes and sign-ins.",
    href: "/dashboard/settings/audit-logs",
    keywords: "history security",
  },
];

/** Roles & permissions: its two pages are tabs of one. */
export const ROLES_SETTING = COMPANY_SETTINGS.find((setting) => setting.key === "roles")!;

/** The global Settings page itself. */
export const SETTINGS_HREF = "/dashboard/settings";

/** Your own profile: under Settings' address, but yours, not a setting. */
const PROFILE_HREF = "/dashboard/settings/profile";

/** A page of Settings itself, where the rail opens Settings' own panel. */
export function isSettingsPage(pathname: string) {
  return within(pathname, SETTINGS_HREF) && !within(pathname, PROFILE_HREF);
}

let lastRaw: string | null = null;
let lastList: string[] = [];

/**
 * A session's permissions as a list of keys. Sign-in stores them as a JSON
 * string, so `includes` on the raw value would match part of a longer key.
 */
export function permissionList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((key): key is string => typeof key === "string");
  if (typeof value !== "string") return [];
  if (value !== lastRaw) {
    let parsed: unknown = [];
    try {
      parsed = JSON.parse(value);
    } catch {
      parsed = [];
    }
    lastRaw = value;
    lastList = Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === "string") : [];
  }
  return lastList;
}

function hasAll(granted: readonly string[], needed: readonly string[] | undefined) {
  return (needed ?? []).every((key) => granted.includes(key));
}

/** A module's settings as this person may see them: only the tabs they can open, or null. */
export function visibleSettings(
  settings: ModuleSettings | undefined,
  role: unknown,
  permissions: unknown,
): ModuleSettings | null {
  const granted = permissionList(permissions);
  if (!settings || !isFullAdminRole(role) || !hasAll(granted, settings.permissions)) return null;
  const tabs = settings.tabs.filter((tab) => hasAll(granted, tab.permissions));
  return tabs.length ? { ...settings, tabs } : null;
}

/** Whether this person may open a company setting. */
export function canSeeCompanySetting(setting: CompanySetting, role: unknown, permissions: unknown) {
  return (setting.anyRole || isFullAdminRole(role)) && hasAll(permissionList(permissions), setting.permissions);
}

/**
 * What Settings lists for this person, in its panel and on its page: the
 * company pages they may open, then each module's settings.
 */
export function settingsMenu(role: unknown, permissions: unknown) {
  return {
    company: COMPANY_SETTINGS.filter((setting) => canSeeCompanySetting(setting, role, permissions)),
    modules: MODULE_SETTINGS.flatMap((settings) => {
      const visible = visibleSettings(settings, role, permissions);
      return visible ? [visible] : [];
    }),
  };
}

/** The company setting a path is on: its own page or one of its tabs. */
export function companySettingFor(pathname: string): CompanySetting | null {
  return (
    COMPANY_SETTINGS.find((setting) =>
      [setting.href, ...(setting.tabs ?? []).map((tab) => tab.href)].some((href) => within(pathname, href)),
    ) ?? null
  );
}

/** The path is the page or one under it. */
function within(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(href + "/");
}

/** The tab a path is on: the longest tab address it's within. */
export function tabFor<T extends { href: string }>(tabs: readonly T[], pathname: string): T | null {
  return (
    tabs
      .filter((tab) => within(pathname, tab.href))
      .sort((a, b) => b.href.length - a.href.length)[0] ?? null
  );
}

/** The module settings page a path belongs to, if any. */
export function settingsFor(pathname: string): ModuleSettings | null {
  return MODULE_SETTINGS.find((settings) => tabFor(settings.tabs, pathname)) ?? null;
}

/**
 * Who may open an address, for the proxy: null when it isn't a settings
 * page, else whether this role and these permissions may open it.
 */
export function settingsAccess(pathname: string, role: unknown, permissions: unknown): boolean | null {
  // Your own profile is yours, not a company setting.
  if (within(pathname, PROFILE_HREF)) return null;

  const granted = permissionList(permissions);
  const settings = settingsFor(pathname);
  if (settings) {
    const tab = tabFor(settings.tabs, pathname);
    return Boolean(isFullAdminRole(role) && hasAll(granted, settings.permissions) && hasAll(granted, tab?.permissions));
  }

  const company = companySettingFor(pathname);
  if (company) return canSeeCompanySetting(company, role, permissions);
  if (within(pathname, SETTINGS_HREF)) return isFullAdminRole(role);
  return null;
}
