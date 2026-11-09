# API issues

The list from the UI redesign has been worked through. What's left needs a decision or a real-data check.

## Still open

### Security: most permission checks aren't running

`JwtAuthGuard` reads the metadata key `'permissions'`, but many controllers set `'permission'` without the "s". Nothing reads that spelling, so those endpoints only check that someone is logged in. That's 132 checks across payroll, tax, salary advance, employee management, onboarding, offboarding, offers and leave types, including approving a payroll run. Any logged-in employee can call them. The other 342 checks work.

To fix it, rename the key to `'permissions'` across the backend. Before doing that, check every role has the permission keys it needs, or people will start getting 403s on pages they use today.

### Other

| Issue | Where | What's needed |
| --- | --- | --- |
| Timezone comes from the company's primary location | `AttendanceSettingsService.getCompanyTimeZone` | Companies across timezones all use the primary location's. Per-employee timezones would need each employee's location. |
| `JWT_EXPIRATION=60` in the local `.env` | `backend/.env` | The comment beside it says 23 hours. 60 seconds is fine for testing refresh, but check production's value. |

## Fixed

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
