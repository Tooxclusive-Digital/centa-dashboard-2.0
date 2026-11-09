# API issues

The list from the UI redesign has been worked through. What's left needs a deploy step, a decision or a real-data check.

## Before deploying the backend

Permission checks on 133 routes are now switched on. Do these in order, or people will get 403s:

1. Run `backend/sql/grant-enforced-permissions.sql` against the database. It shows what it will add, per company and role, then adds it. It only adds rows and is safe to run twice.
2. Deploy the backend.
3. In the backend's production environment, set `CACHE_TTL=600`, or remove it to use the new 10-minute default. If production sets a long value, it overrides the default.
4. Done: the dashboard reads `OPENAI_API_KEY` and `GOOGLE_CLIENT_SECRET`, renamed on Railway on 2026-11-09.

What this changes for people:

- **Payroll specialists** can no longer mark a run in progress or paid, discard a run, or approve salary advances. Their role never included these; nothing was checking.
- **Finance officers and payroll specialists** can approve pay runs, because payroll settings offers them as approvers.
- **Custom roles** only keep what is ticked for them on the Permissions page. Check these before deploying.
- **A company that unticked one of these permissions** gets it back from the SQL. Those ticks never took effect, and nothing records which were deliberate.
- **Leave auto-approve starts running**, daily at 7am server time. Every company has the default of 7 days, so the first run approves pending requests that are more than 7 days old and whose leave hasn't started yet. Set it to 0 in Leave settings for any company that doesn't want this.

## Reporting-line access (line manager phases 0 and 1)

Access now follows the reporting line, not the role. Everyone sees themselves and everyone under them, at any depth. Only these roles see the whole company: super admin, admin and HR manager, plus finance officer and payroll specialist for expenses. The rules live in `backend/src/common/team-scope/team-scope.service.ts`.

After deploying the backend, run `backend/sql/fix-manager-review-reviewers.sql`. It moves manager reviews that haven't started to the reviewee's line manager (or the default manager), and lists each change before applying it.

What this changes for people:

- **Managers' lists are their team only:** tasks, reviews, feedback, the performance overview and reports, leave, expenses, asset requests, the timesheet and the rota calendar. Counts match the lists.
- **Opening a record by ID** (a task, a review, an expense, an asset request, or someone's leave, shifts or balance) returns 403 outside your line. Expense and asset requests didn't check the company before, so they could be read from another company.
- **"Manager" approval steps** for expenses and asset requests go to the requester's own line manager, else the default manager. Before, anyone with the manager role could approve anyone's. Leave falls back to the default manager before the super admin.
- **Tasks:**
  - Anyone with people under them can assign tasks to them, including a team where everyone reports to them. These tasks don't need approval.
  - A task you add for yourself goes to your line manager (or the default manager) for approval. Someone higher up can only decide it once it has escalated (see Approvals below).
  - Owners can edit the wording and start a draft, but can't change the status or the owner.
  - Owners can archive only tasks they added themselves.
  - Editing a task no longer changes who it was assigned by.
- **Reviews:** a manager review is written by the reviewee's line manager, and a self review by the reviewee. Before, both went to whoever created the review.
- **Dashboard:**
  - The Tasks page is in the nav for anyone who can read tasks.
  - The task page shows Approve/Reject while a task waits for approval.
  - The owner picker lists only your people (HR still sees everyone).
  - The approval email opens the task itself.

## Approvals inbox (line manager phase 2)

Do these in order:

1. Run `backend/sql/add-approval-delegations.sql` **before** deploying this backend. Every approval checks this table for stand-ins, so approvals fail without it. The matching drizzle migration is `0028_approval_delegations`.
2. Deploy the backend.

What this changes for people:

- **One inbox** at `/dashboard/approvals` and `/ess/approvals` for leave, expenses, asset requests and tasks, with approve and reject in place and bulk actions. It shows in the menu with a count, only for people with something to approve or someone reporting to them.
- **Approval steps** in leave, expense and asset settings are now an ordered list: line manager, manager's manager, department head, any role, or one named person. Later steps can apply only above a number of days (leave) or an amount (expenses).
- **Stand-ins:** anyone can hand over their approvals for a date range from the inbox.
- **Reminders and escalation** (Settings › Access control › Approvals): a reminder after 2 days and escalation after 5 by default. Once escalated, the approver's manager and HR can decide it too. It escalates straight away if the approver is on leave with no stand-in.
- **A change of manager** moves pending leave to the new manager. Expenses, assets and tasks already follow the current manager.
- **Indirect reports:** managers can see everyone under them, but only the direct line manager approves until a request escalates.
- **Fixed along the way:**
  - Multi-level expense and asset chains ran in reverse order, so finance decided before the line manager. In-flight requests keep the order they started with.
  - "Finance manager" was offered as an approver, but no such role exists. It now means finance officer.
  - The leave approver options "HR" and "CEO" and the default chain's "line manager" threw errors.
  - Rejecting a single-level leave request didn't check who was rejecting.
  - The review sheet decided who could approve by job role in the browser. It now asks the server.
  - The leave approval email went to the line manager even when another step came first.

## My team (line manager phase 3)

No database or deploy steps beyond the phases before it.

- **My team** at `/dashboard/team` and `/ess/team` shows the people under you: who's in today, task progress, this cycle's review, two weeks of leave, and probation ends, birthdays and work anniversaries for the next 30 days. It appears in the menu only for people with reports, and it's always your own line, including for HR.
- **Actions on each person:** assign a task, give feedback, and start or open their review. Starting a review is only offered for direct reports, because the review belongs to their line manager.
- **Portal managers can now do this work.** The portal task form can assign to someone under you, and `/ess/performance/reviews/team/[id]` is the dashboard's review page.

**A permissions bug on `main`, fixed in this branch.** Nine routes listed alternative permissions, but the guard requires all of them. Until this ships:

- People with the employee role can't send feedback or save answers on a review.
- The manager role can't read or write review conclusions.
- Only roles holding every key (super admin, admin, HR) get through.

These routes now need any one of the keys. Reading a review's answers or conclusion is checked per person: the reviewer, or someone who can see the reviewee, and the reviewee only once it's finished.

## Team work and grading (line manager phase 4)

Run `backend/sql/add-team-grading.sql` **before** deploying this backend. Task lists read the new column, so they fail without it. It only adds columns and tables and is safe to run twice. The matching drizzle migration is `0029_team_grading`.

What this changes for people:

- **Team tasks:** when a task goes to a team, you choose one shared task or a separate copy for each person. Shared is the default in the form.
- **A shared task** has one progress record and one comment thread for everyone on it. Its page shows the team instead of one owner, and edits to the title or dates apply to everyone.
- **Rating tasks in a manager review:** every task gets 1 to 5 stars. A shared task gets one team-result rating, seen in every member's review, plus a contribution rating for each person.
- **Suggested score:** the ratings produce a score out of 100, averaged by task weight. HR sets the team and individual split in Performance › General settings (default 50/50).
- **Adjusting the score:** the reviewer can change it, but a different score needs a reason before the review can be completed. Both the suggestion and the reason are stored.
- **Who can work on a task:** adding progress, comments or files now needs you to be the owner, on the same shared task, above them in the line, or HR. Before, anyone in the company could.

Limits:

- Team tasks that already exist stay as separate copies.
- Someone who joins or leaves a team later isn't added to or removed from its shared tasks.
- A shared task's team result is one rating, so if a team spans two reviewers the last save wins.
- Team tasks are created from the dashboard. The portal assigns to one person at a time.
- Ratings apply to manager reviews only, not self or peer reviews or the separate Appraisals module.

## Manager lifecycle (line manager phase 5)

Run `backend/sql/add-manager-lifecycle.sql` **before** deploying this backend. It only adds, and is safe to run twice. The matching drizzle migration is `0030_manager_lifecycle_and_extras`, shared with phase 6.

- **Probation:** on My team the line manager recommends confirm, extend or end, and is reminded 14 and 3 days before the end date. HR decides from the Approvals inbox, or sends it back with a reason. Confirming and extending update the employee. Ending records the decision, and HR then runs the offboarding as usual.
- **Timesheet corrections:** employees request one from the portal timesheet, and their line manager decides in the inbox. Approving updates the record, or creates it for a missed day, and leaves an adjustment trail.
- **Manager checklist items:** onboarding templates offer first-week plan, buddy and 30-day check-in as manager tasks. Offboarding items can be marked "the line manager does this". They appear on My team.
- **Rota:** managers can only assign, change or remove shifts for their own people. Removing shifts wasn't checked at all before. Editing a clock-in directly follows the same rule, and now checks the company.
- **Blocked and reserved days** are HR only.

## One-to-ones, objectives, calibration, digest (line manager phase 6)

Run in this order:

1. `backend/sql/add-one-on-ones-objectives-calibration.sql` **before** deploying. Task lists read a new column, so they fail without it.
2. Deploy the backend.
3. `backend/sql/merge-appraisals-into-reviews.sql`, after checking its printed preview. Change its last line to `ROLLBACK` for a dry run.

What's new:

- **One-to-ones:** a manager books one from My team. There's a shared agenda that can link tasks, shared notes, and private notes only their author sees. Open items carry into the next meeting. Only the two people can open it, HR included.
- **Objectives:** HR sets company objectives and managers set team ones under them. Tasks link to an objective, and progress rolls up. A team task counts once.
- **Calibration:** HR and managers of managers compare finished reviews across teams, by score band and by reviewer, and can adjust a score with a reason. It replaces the score everyone sees and keeps the reviewer's original.
- **Weekly digest:** a Monday email for managers. It's **off by default**; turn it on in Performance › General settings.
- **Reviews and Appraisals:** the daily job now creates manager reviews instead of old-style appraisals. The script copies old appraisals that someone worked on into Reviews.

Limits on the merge:

- The old `performance_appraisal*` tables and pages stay. Nothing is deleted, and removing them is a separate decision once you've checked the copied history.
- Copied reviews carry the score, recommendation and note. Competency-level detail stays in the old tables.
- Empty appraisals the old job created, and any with no manager login, aren't copied.

## Still open

### Line manager: after the phases

- **Company-wide "who's off":** My team shows only your own line. Nothing shows the whole company to staff.
- **Mobile app:** no approvals screen yet. Reminders appear in its notification list but don't open anything. It waits for the app's redesign.
- **New-request alerts:** expense and asset approvers only learn of a new request from the inbox count and the day-2 reminder. Leave and tasks also send an email.
- **Leave utilisation report** still shows company-wide totals by type and department. It has no individual rows.

### Security: 66 role checks aren't running

Sixteen controllers use `@SetMetadata('roles', [...])`, and no guard reads `'roles'`, so those routes only check that someone is logged in. They include the default manager and two-step settings, employee groups and the off-cycle history. The fix is to swap each for a permission key, as the rest of the backend does, and grant those keys like the SQL above. That needs choosing a key for each route.

### Other

| Issue | Where | What's needed |
| --- | --- | --- |
| `JWT_EXPIRATION=60` in the local `.env` | `backend/.env` | The comment beside it says 23 hours. 60 seconds is fine for testing refresh, but check production's value. |
| Performance settings nothing reads | `performance-settings` | Self review, require rating, score scale, review reminders, task reminder frequency, default manager, manager override, auto-finalise and include new employees all save, but no code uses them. They're hidden from General settings until they're built. |

## Fixed

**Access and company scoping**
- The 133 permission checks that used the wrong metadata key now run.
- Tax filing downloads and the employee template needed no login. They now do, and only return your own company's data.
- Candidates needed no login and returned every company's. Now it needs `applications.read` and returns people who applied to your company. Paging counts candidates, not skill rows.
- The self-service salary, bank, payslip, bonus and profile routes took any employee ID. You now get your own, or anyone in your company with the matching permission.
- Announcements: read, edit and delete check the company, and duplicate titles are per company.
- Deleting an employee group checks the company.
- All six AI routes require a session and read `OPENAI_API_KEY`.

**Admin routes**
- `POST /permissions/sync`, `/permissions/company/sync`, `/permissions/seed`, `/seed`, `/company-settings/backfill-onboarding` and `/holidays/year-public-holidays` are commented out. The permission catalog now seeds itself on startup, and the SQL adds any missing keys.
- The placeholder `/calibration` routes and `GET /offers/:id` are off.
- Bank account lookup needs a login. The invite and onboarding forms send it.

**More company scoping**
- Announcement comments and reactions check the company.
- Pay run detail, summary and approval status check the company.

**Routes and data**
- Announcement `category` and `create-elements` now come before `:id`, and leave policy `bulk` before `:leaveTypeId`. This was tidying: the backend runs on Fastify, which matches fixed paths before `:id` whatever the order, so those routes weren't actually blocked.
- Employee variance rows carry the employee ID. The table groups by it and links each name.
- Off-cycle history uses the pay run table, so each run opens its run page.
- The announcement feed pages with `limit` and `offset` (20 by default, 50 at most) and returns the image. The dashboard shows images and has "Show older posts".
- Pay schedules extend themselves daily, keeping at least three or four future dates.
- Leave auto-approve runs daily. 0 turns it off; leave that has already started is left for a person.
- The appraisal job runs daily instead of once a year, so frequency and new joiners take effect. It skips appraisals that already exist. Every company with auto-create on (the default) now gets appraisals created for active staff.
- Attendance follows the rota. On a day with shifts assigned, only rostered staff are expected: the timesheet hides everyone else unless they clocked in, the monthly summary doesn't count them absent, and the employee calendar shows "Day off". Rostered staff who don't come in are absent even on a weekend or holiday, unless on leave. Days with no shifts at all work as before.
- The cache keeps results for 10 minutes by default instead of 24 hours. Today's timesheet is keyed by date, so it can't show yesterday after midnight.
- The monthly job that reset every company's cache version to 1 is off. Resetting let old cached results come back once the version climbed again.
- The employee portal calendar failed to load any month containing a holiday or leave, because its response check didn't allow those statuses.
- The appraisal job read its settings under the wrong names, so turning auto-create off or changing the frequency was ignored.
- Lateness, clock times and which day a clock-in counts towards use the person's location timezone, falling back to the company's. What counts as "today" in company-wide summaries stays in the company's timezone.
- Payroll general settings returns the proration method.
- Leave utilization and the department leave summary count approved leave only.

**Session and tokens**
- A refreshed token is now saved to the session cookie, so reloads don't start on an expired one.
- Tokens are refreshed before they expire, and parallel requests share one refresh.
- Only one pair of axios interceptors exists, and a stale token passed by a caller is replaced.
- A failed next pay date or company summary load is an error with Retry, not an empty value cached for 5 minutes. Home, Payroll overview and Run payroll share one query.
- `expiresIn` is now seconds, as the dashboard and the mobile app already assumed.
- A refused permission now returns 403 instead of 401, so it no longer triggers a pointless token refresh.

**Attendance**
- Week-to-date rate and 30-day absenteeism count real working days, without weekends, holidays or approved leave.
- Today and past days share one set of status rules, using the company's start time and each person's shift.
- New `holiday` and `on_leave` statuses, on the admin and employee timesheets.
- Average check-in and "no comparison yet" are correct.
- Monthly rows include the employee's UUID, so that table has row click.
- Department summary counts expected working days up to today, for active staff.
- Timezone comes from the company's location instead of always `Africa/Lagos`.
- Rota shifts can be changed, and moving one onto a day that already has a shift is refused.

**Found while fixing**
- Shift start times of `08:00:00` built an invalid date, so everyone on a shift counted as late.
- The monthly report counted rejected and pending leave as leave, used other companies' holidays, and counted future days as absent.
- Department summary missed clock-ins on the last day of the month.
- Private task comments couldn't be edited or deleted by their author.

**Employee home**
- To-dos have real due dates, upcoming approved leave is returned, and announcements are capped at 10.

**Performance**
- HR requesting changes reopens the review.
- Only the assigned reviewer can save answers, and not once it's submitted.
- The API tells each viewer whether they're the reviewer or HR, and the page uses that instead of guessing from role.
- Conclusion text can be up to 20,000 characters.
- Feedback on a review and on the overview covers the cycle only and skips archived items.
- The overview's Manager and Self feedback counts asked for types that don't exist, so they were always 0.
- The overview returns the top five performers, once each.
- Private task comments are labelled, and hidden from anyone who isn't a manager or their author.
- Review detail returns the cycle name and the employee's photo.
