# CentaHR — Admin Dashboard

The web-based admin interface for CentaHR, a multi-tenant HR management platform built for African businesses. Provides HR managers and administrators with a complete suite of tools to manage their workforce — from recruitment through to payroll, performance, and offboarding.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS + shadcn/ui (Radix UI primitives) |
| State / Data Fetching | TanStack Query (React Query) |
| Forms | React Hook Form + Zod |
| Charts | Recharts |
| Tables | TanStack Table |
| Rich Text | Tiptap |
| Maps | React Leaflet |
| Animations | Framer Motion |
| Auth | NextAuth.js |
| Real-time | Pusher.js |
| PDF Export | html2canvas |
| Logging | Logtail (Better Stack) |
| HTTP | Axios (with retry logic) |


## CI/CD

- **CI:** `.github/workflows/ci.yml` runs on every push to `main` and every pull request into it: typecheck and `next build`. The build uses placeholder environment values, so it never needs real secrets.
- **CD:** Railway deploys `main` from GitHub once CI passes ("Wait for CI" is on in the service settings).

---

## Modules

### Workforce Management
- **Employees** — full employee profiles (personal, employment, compensation, finance, dependants, history), bulk import, org chart, avatar management
- **Departments** — department hierarchy with manager assignment
- **Assets** — company asset tracking and employee assignment
- **Documents** — document storage and management

### Recruitment
- **Jobs & Pipelines** — job postings, applicant tracking pipeline, scorecards, interview scheduling
- **Offer Letters** — PDF offer letter generation with status tracking
- **Onboarding** — checklist-driven onboarding flow with progress tracking

### Payroll & Finance
- **Payroll Runs** — full and off-cycle payroll runs, pay group management, payslip download
- **Pay Schedules** — configurable pay frequencies
- **Benefits** — benefit plan management per pay group
- **Expenses** — expense submission and multi-step approval

### Time & Attendance
- **Attendance** — clock-in/out records, remote assignment, daily reports
- **Shifts** — shift scheduling, rota management
- **Leave** — leave requests, leave policy configuration, holiday calendar

### Performance
- **Appraisals** — self-appraisal, manager review, scoring, review cycles
- **Goals** — goal creation, assignment, approval flow, cycle management
- **Assessments** — 360-degree feedback and peer review

### Company Settings
- **Company Profile** — branding, locations, company-wide settings
- **Integrations** — Google Calendar, Google Meet, Zendesk
- **Announcements** — company-wide announcements with email delivery
- **Settings** — roles, permissions, subscription and billing

---

## Getting Started

### Prerequisites

- Node.js 18+
- CentaHR backend API running

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env.local` file at the root:

```env
NEXT_PUBLIC_API_URL=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
NEXT_PUBLIC_PUSHER_KEY=
NEXT_PUBLIC_PUSHER_CLUSTER=
# Optional. Without the key, the office map falls back to OpenStreetMap.
NEXT_PUBLIC_GOOGLE_MAPS_KEY=
NEXT_PUBLIC_GOOGLE_MAPS_ID=
```

### Running the App

```bash
# development
npm run dev

# production build
npm run build
npm start
```

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/          # login, register, password reset
│   ├── dashboard/       # all HR admin routes
│   │   ├── employees/
│   │   ├── payroll/
│   │   ├── recruitment/
│   │   ├── performance/
│   │   ├── attendance/
│   │   ├── leave/
│   │   ├── benefits/
│   │   ├── expenses/
│   │   ├── assets/
│   │   ├── company/
│   │   ├── integrations/
│   │   └── settings/
│   ├── ess/             # employee self-service portal
│   └── onboarding/      # company onboarding wizard
├── shared/
│   ├── ui/              # reusable UI components
│   ├── hooks/           # shared React hooks
│   └── lib/             # utilities and helpers
└── features/            # domain-driven feature modules
```

The dashboard uses a domain-driven structure within `src/features/` — each entity (employees, payroll, etc.) owns its own types, API calls, form schemas, and UI components, keeping concerns cleanly separated.

---

## Setup Sequence

For a new company onboarding, the recommended setup order is:

1. **Recruitment** — checklist → pipelines → scorecards → offer templates
2. **Staff** — departments → job roles → onboarding templates
3. **Leave** — leave policies → holidays → calendar
4. **Payroll** — pay schedules → pay groups → first payroll run
5. **Attendance** — shift management → rotas

---

## License

Private — All rights reserved. CentaHR © 2024.
