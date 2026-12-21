/**
 * Every report in Centa, in one place: the Reports page lists them, the
 * Reports panel has a link per area, the command menu finds them, and the
 * reports layout guards each page with its permission.
 *
 * A report's permission is the one its API checks, so nobody is shown a
 * report that would refuse them. Permissions are ALL-of, and the reports
 * of one area share one set (the constants below).
 */

export type ReportArea =
  | "people"
  | "culture"
  | "payroll"
  | "expenses"
  | "attendance"
  | "leave"
  | "performance"
  | "learning";

export const REPORT_AREAS: { key: ReportArea; label: string }[] = [
  { key: "people", label: "People" },
  { key: "culture", label: "Culture" },
  { key: "payroll", label: "Payroll" },
  { key: "expenses", label: "Reimbursements" },
  { key: "attendance", label: "Attendance" },
  { key: "leave", label: "Leave" },
  { key: "performance", label: "Performance" },
  { key: "learning", label: "Learn" },
];

export type ReportEntry = {
  /** Stable key, used to remember starred reports. */
  id: string;
  area: ReportArea;
  title: string;
  /** One line: what it answers. */
  description: string;
  href: string;
  permissions: readonly string[];
  /** Other words people search with. */
  keywords?: string;
};

// Who works here: the people who manage employee records.
const PEOPLE = ["employees.manage"] as const;
// Shoutouts and values: the people who run the feed.
const CULTURE = ["announcements.manage", "company.manage"] as const;
const PAYROLL = ["payroll.reports.read"] as const;
const EXPENSES = ["expenses.manage"] as const;
const ATTENDANCE = ["attendance.settings"] as const;
const LEAVE = ["leave.reports"] as const;
// The company's appraisal scores and feedback: HR, admins and super admins.
const PERFORMANCE = ["performance.settings"] as const;
// Everyone's courses: the people who run Learn.
const LEARNING = ["learning.manage"] as const;

export const REPORTS_HOME = "/dashboard/reports";

export const REPORTS: readonly ReportEntry[] = [
  {
    id: "people.headcount",
    area: "people",
    title: "Headcount",
    description: "How many people work here, by department, office and status, month by month.",
    href: "/dashboard/reports/people/headcount",
    permissions: PEOPLE,
    keywords: "staff employees workforce size growth",
  },
  {
    id: "people.movements",
    area: "people",
    title: "Joiners and leavers",
    description: "Who started and who left in a period, and how and why they left.",
    href: "/dashboard/reports/people/joiners-and-leavers",
    permissions: PEOPLE,
    keywords: "hires starters new hires exits resignations terminations",
  },
  {
    id: "people.turnover",
    area: "people",
    title: "Turnover",
    description: "The share of people who left, voluntary and involuntary, by month and department.",
    href: "/dashboard/reports/people/turnover",
    permissions: PEOPLE,
    keywords: "attrition churn retention exits",
  },
  {
    id: "people.tenure",
    area: "people",
    title: "Length of service",
    description: "How long people have worked here, by band and by department.",
    href: "/dashboard/reports/people/length-of-service",
    permissions: PEOPLE,
    keywords: "tenure service years anniversary",
  },
  {
    id: "culture.shoutouts",
    area: "culture",
    title: "Shoutouts",
    description: "Recognition by value and by team: who gives thanks and who receives it.",
    href: "/dashboard/reports/culture/shoutouts",
    permissions: CULTURE,
    keywords: "recognition kudos values appreciation feed",
  },
  {
    id: "payroll.salaries",
    area: "payroll",
    title: "Salary report",
    description: "Pay by employee, salary bands and spend by department.",
    href: "/dashboard/reports/payroll/salaries",
    permissions: PAYROLL,
    keywords: "salaries pay bands monthly",
  },
  {
    id: "payroll.deductions",
    area: "payroll",
    title: "Deductions",
    description: "What was deducted from pay, by month and by employee.",
    href: "/dashboard/reports/payroll/deductions",
    permissions: PAYROLL,
    keywords: "paye tax pension nhf",
  },
  {
    id: "payroll.year-to-date",
    area: "payroll",
    title: "Year to date",
    description: "Payroll totals for the current year, for the company and each person.",
    href: "/dashboard/reports/payroll/year-to-date",
    permissions: PAYROLL,
    keywords: "ytd annual",
  },
  {
    id: "payroll.variance",
    area: "payroll",
    title: "Payroll variance",
    description: "How the latest pay run differs from the one before.",
    href: "/dashboard/reports/payroll/variance",
    permissions: PAYROLL,
    keywords: "changes compare last month",
  },
  {
    id: "payroll.cost",
    area: "payroll",
    title: "Payroll cost",
    description: "Gross pay by department and pay group.",
    href: "/dashboard/reports/payroll/cost",
    permissions: PAYROLL,
    keywords: "spend department pay group",
  },
  {
    id: "payroll.off-cycle",
    area: "payroll",
    title: "Off-cycle payroll",
    description: "Payments made outside the regular pay run.",
    href: "/dashboard/reports/payroll/off-cycle",
    permissions: PAYROLL,
    keywords: "bonus correction",
  },
  {
    id: "payroll.gl-summary",
    area: "payroll",
    title: "GL summary",
    description: "Payroll journal lines for your general ledger.",
    href: "/dashboard/reports/payroll/gl-summary",
    permissions: PAYROLL,
    keywords: "general ledger accounts journal",
  },
  {
    id: "payroll.loans",
    area: "payroll",
    title: "Loan monthly summary",
    description: "Salary advances issued, repaid and still outstanding.",
    href: "/dashboard/reports/payroll/loans",
    permissions: PAYROLL,
    keywords: "salary advance outstanding",
  },
  {
    id: "payroll.loan-repayments",
    area: "payroll",
    title: "Loan repayments",
    description: "What each employee has repaid so far.",
    href: "/dashboard/reports/payroll/loan-repayments",
    permissions: PAYROLL,
    keywords: "salary advance repaid",
  },
  {
    id: "expenses.reimbursements",
    area: "expenses",
    title: "Reimbursements",
    description: "Every claim, with its category, purpose, amount, status and payment method.",
    href: "/dashboard/reports/expenses/reimbursements",
    permissions: EXPENSES,
    keywords: "expenses claims",
  },
  {
    id: "attendance.summary",
    area: "attendance",
    title: "Attendance summary",
    description: "Days present, late, absent and on leave, and the month for each person.",
    href: "/dashboard/reports/attendance/summary",
    permissions: ATTENDANCE,
    keywords: "late absent present clock",
  },
  {
    id: "attendance.departments",
    area: "attendance",
    title: "Department summary",
    description: "Which departments attend best and worst, and each one's rate.",
    href: "/dashboard/reports/attendance/departments",
    permissions: ATTENDANCE,
    keywords: "teams rate",
  },
  {
    id: "attendance.shifts",
    area: "attendance",
    title: "Shift reports",
    description: "Who was rostered each month, and who turned up.",
    href: "/dashboard/reports/attendance/shifts",
    permissions: ATTENDANCE,
    keywords: "rota roster turnout",
  },
  {
    id: "leave.balances",
    area: "leave",
    title: "Leave balance",
    description: "Each person's entitlement, days used and balance, by leave type and year.",
    href: "/dashboard/reports/leave/balances",
    permissions: LEAVE,
    keywords: "entitlement remaining days",
  },
  {
    id: "leave.utilization",
    area: "leave",
    title: "Leave utilization",
    description: "Days requested this year, by leave type and by department.",
    href: "/dashboard/reports/leave/utilization",
    permissions: LEAVE,
    keywords: "usage taken",
  },
  {
    id: "performance.appraisals",
    area: "performance",
    title: "Appraisal summary",
    description: "Each person's appraisal score and promotion recommendation.",
    href: "/dashboard/reports/performance/appraisals",
    permissions: PERFORMANCE,
    keywords: "reviews scores promotion",
  },
  {
    id: "performance.tasks",
    area: "performance",
    title: "Task achievement",
    description: "Who has what to deliver, and whether it's on track.",
    href: "/dashboard/reports/performance/tasks",
    permissions: PERFORMANCE,
    keywords: "goals objectives",
  },
  {
    id: "performance.feedback",
    area: "performance",
    title: "Feedback",
    description: "Who is giving and receiving 360° feedback.",
    href: "/dashboard/reports/performance/feedback",
    permissions: PERFORMANCE,
    keywords: "360",
  },
  {
    id: "performance.competencies",
    area: "performance",
    title: "Competency heatmap",
    description: "How many people sit at each level of each competency.",
    href: "/dashboard/reports/performance/competencies",
    permissions: PERFORMANCE,
    keywords: "skills levels",
  },
  {
    id: "learning.completion",
    area: "learning",
    title: "Course completion",
    description: "Who has finished each course, who is late, and how many questions they got right first time.",
    href: "/dashboard/reports/learning/completion",
    permissions: LEARNING,
    keywords: "learn training courses certificates lessons overdue",
  },
];

/** An area's own page of reports, linked from the Reports panel: /dashboard/reports/payroll. */
export const reportAreaHref = (area: ReportArea) => `${REPORTS_HOME}/${area}`;

/** What it takes to see an area's page: what its reports need. */
export function reportAreaPermissions(area: ReportArea): readonly string[] {
  return REPORTS.find((report) => report.area === area)?.permissions ?? [];
}

/** The area whose page a path is: its own page, not a report in it. */
export function reportAreaAt(pathname: string): ReportArea | undefined {
  return REPORT_AREAS.find((area) => pathname === reportAreaHref(area.key))?.key;
}

const can = (permissions: readonly string[], report: ReportEntry) =>
  report.permissions.every((key) => permissions.includes(key));

/** The reports this person can open. */
export function reportsFor(permissions: readonly string[]): ReportEntry[] {
  return REPORTS.filter((report) => can(permissions, report));
}

/** The report a path belongs to, if any. */
export function reportAt(pathname: string): ReportEntry | undefined {
  return REPORTS.find((report) => pathname === report.href || pathname.startsWith(report.href + "/"));
}

/** Every permission that opens at least one report: Reports shows for any of them. */
export const ANY_REPORT_PERMISSIONS: readonly string[] = Array.from(
  new Set(REPORTS.flatMap((report) => report.permissions)),
);
