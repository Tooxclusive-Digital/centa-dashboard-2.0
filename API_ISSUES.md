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

## Still open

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
