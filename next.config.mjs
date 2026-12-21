import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The API, as this app's server reaches it. In production set API_URL to the
 * private address (http://web.railway.internal:<port>). Read at build time:
 * redeploy after changing it.
 */
const apiUrl = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_BACKEND_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

/** @type {import('next').NextConfig} */
const nextConfig = {
  // The Dockerfile builds with NEXT_OUTPUT=standalone: a self-contained
  // server.js with only the dependencies it uses, for a small image.
  // Everywhere else (Railway, CI, local) keeps the default build that
  // `next start` serves.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,

  // Pin the workspace root: a stray lockfile in the home directory
  // otherwise makes Turbopack take the whole home folder as the project,
  // which makes `next dev` slow to compile and prone to hanging.
  turbopack: {
    root: path.dirname(fileURLToPath(import.meta.url)),
  },

  // Reports moved out of each module into one place (/dashboard/reports);
  // Holidays, Blocked days and Reserved days moved out of Leave settings;
  // Company left the menu (its pages went to Org and Settings) and each
  // module's settings became one page with tabs. Old addresses, from
  // bookmarks, emails and the help centre, still work.
  async redirects() {
    const moved = [
      ["/dashboard/payroll/reports", "/dashboard/reports/payroll"],
      ["/dashboard/payroll/reports/summary", "/dashboard/payroll/history"],
      ["/dashboard/payroll/reports/summary/approvals/:id", "/dashboard/payroll/history/:id"],
      ["/dashboard/payroll/reports/salary-report-monthly", "/dashboard/reports/payroll/salaries"],
      ["/dashboard/payroll/reports/deductions-summary", "/dashboard/reports/payroll/deductions"],
      ["/dashboard/payroll/reports/ytd", "/dashboard/reports/payroll/year-to-date"],
      ["/dashboard/payroll/reports/off-cycle", "/dashboard/reports/payroll/off-cycle"],
      ["/dashboard/payroll/reports/variance-report", "/dashboard/reports/payroll/variance"],
      ["/dashboard/payroll/reports/cost-report", "/dashboard/reports/payroll/cost"],
      ["/dashboard/payroll/reports/gl-summary-report", "/dashboard/reports/payroll/gl-summary"],
      ["/dashboard/payroll/reports/loan-summary", "/dashboard/reports/payroll/loans"],
      ["/dashboard/payroll/reports/loan-repayment", "/dashboard/reports/payroll/loan-repayments"],
      ["/dashboard/payroll/reports/reimbursement-report", "/dashboard/reports/expenses/reimbursements"],
      ["/dashboard/attendance/reports", "/dashboard/reports/attendance"],
      ["/dashboard/attendance/reports/attendance-summary", "/dashboard/reports/attendance/summary"],
      ["/dashboard/attendance/reports/department-summary", "/dashboard/reports/attendance/departments"],
      ["/dashboard/attendance/reports/shift-reports", "/dashboard/reports/attendance/shifts"],
      ["/dashboard/leave/settings/holidays", "/dashboard/leave/holidays"],
      ["/dashboard/leave/settings/blocked-days", "/dashboard/leave/blocked-days"],
      ["/dashboard/leave/settings/reserved-days", "/dashboard/leave/reserved-days"],
      ["/dashboard/leave/reports", "/dashboard/reports/leave"],
      ["/dashboard/leave/reports/leave-balance", "/dashboard/reports/leave/balances"],
      ["/dashboard/leave/reports/leave-utilization", "/dashboard/reports/leave/utilization"],
      ["/dashboard/performance/reports", "/dashboard/reports/performance"],
      ["/dashboard/performance/reports/appraisal-summary", "/dashboard/reports/performance/appraisals"],
      ["/dashboard/performance/reports/goal-achievement", "/dashboard/reports/performance/tasks"],
      ["/dashboard/performance/reports/feedback", "/dashboard/reports/performance/feedback"],
      ["/dashboard/performance/reports/competency-heatmap", "/dashboard/reports/performance/competencies"],
      ["/dashboard/performance/reports/participation-analysis", "/dashboard/reports/performance"],
      ["/dashboard/company", "/dashboard/org/structure/departments"],
      ["/dashboard/company/departments", "/dashboard/org/structure/departments"],
      ["/dashboard/company/offices/:path*", "/dashboard/org/structure/offices/:path*"],
      ["/dashboard/company/org-chart", "/dashboard/org/org-chart"],
      ["/dashboard/company/job-roles", "/dashboard/org/structure/job-roles"],
      ["/dashboard/employees/groups", "/dashboard/org/structure/teams"],
      ["/dashboard/employees/onboarding-templates/:path*", "/dashboard/org/settings/onboarding-templates/:path*"],
      ["/dashboard/employees/offboarding-process", "/dashboard/org/settings/offboarding-process"],
      // One form adds people, with or without onboarding tasks.
      ["/dashboard/employees/onboarding/new", "/dashboard/employees/invite?onboarding=1"],
      // Each part of a record is edited on its own page, from the profile.
      ["/dashboard/employees/:id/edit", "/dashboard/employees/:id"],
      ["/dashboard/settings/asset-approvals", "/dashboard/org/settings/asset-approvals"],
      ["/dashboard/settings/announcements", "/dashboard/culture/settings/posts"],
      // Learn has no settings: a course's rules are on the course.
      ["/dashboard/learning/settings/:path*", "/dashboard/learning"],
      ["/dashboard/settings/expense-configuration", "/dashboard/payroll/settings/reimbursement-approvals"],
      ["/dashboard/recruitment/pipelines", "/dashboard/recruitment/settings/pipeline"],
      ["/dashboard/recruitment/scorecards", "/dashboard/recruitment/settings/scorecards"],
      ["/dashboard/recruitment/email-templates", "/dashboard/recruitment/settings/email-templates"],
      ["/dashboard/recruitment/offer-templates/:path*", "/dashboard/recruitment/settings/offer-templates/:path*"],
      ["/dashboard/attendance/settings", "/dashboard/time/settings/attendance"],
      ["/dashboard/attendance/settings/shift-management/:path*", "/dashboard/time/settings/shifts/:path*"],
      ["/dashboard/leave/settings", "/dashboard/time/settings/leave"],
      ["/dashboard/leave/settings/types-policies/:path*", "/dashboard/time/settings/leave-types/:path*"],
    ];
    // Not permanent: browsers would cache a 308 for good.
    return [
      ...moved.map(([source, destination]) => ({ source, destination, permanent: false })),
      // Reports picked an area with ?area=; each area has its own page now.
      {
        source: "/dashboard/reports",
        has: [
          {
            type: "query",
            key: "area",
            value: "(?<area>people|culture|payroll|expenses|attendance|leave|performance)",
          },
        ],
        destination: "/dashboard/reports/:area",
        permanent: false,
      },
    ];
  },

  // Browsers call /backend/... here (src/lib/backend-url.ts); this forwards
  // it to the API.
  async rewrites() {
    return [{ source: "/backend/:path*", destination: `${apiUrl}/:path*` }];
  },

  // Images are shown as they are: Next's image optimizer (/_next/image) is
  // off. `domains` is deprecated in Next 16; these hosts are the same list.
  images: {
    unoptimized: true,
    remotePatterns: [
      "centa-hr.s3.eu-west-3.amazonaws.com",
      "centa-hr.s3.amazonaws.com",
    ].map((hostname) => ({ protocol: "https", hostname })),
  },
  httpAgentOptions: {
    keepAlive: false, // ✅ don't reuse stale TCP connections
  },

  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
    // Forwarded API calls may take a while (bulk import, payroll); the
    // default 30 seconds would cut them off.
    proxyTimeout: 300_000,
  },

  async headers() {
    return [
      {
        // matching all API routes
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Credentials", value: "true" },
          {
            key: "Access-Control-Allow-Origin",
            value: `${process.env.NEXT_PUBLIC_BACKEND_URL}`,
          },
          {
            key: "Access-Control-Allow-Methods",
            value: "GET,OPTIONS,PATCH,DELETE,POST,PUT",
          },
          {
            key: "Access-Control-Allow-Headers",
            value:
              "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
