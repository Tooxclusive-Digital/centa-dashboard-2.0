import { expect, settle, test } from "./support/app";

/*
 * Continuous feedback on a task: what's been given shows on the task, and
 * someone other than the owner can give their own from there.
 */

test.afterEach(async ({ pageErrors }) => {
  expect(pageErrors, "the page threw").toEqual([]);
});

const TASK_ID = "00000000-0000-4000-8000-000000000201";
const OWNER_ID = "00000000-0000-4000-8000-000000000202";

test("feedback on a task shows there, and can be given from it", async ({ page }) => {
  await page.route(`**/backend/api/performance-goals/${TASK_ID}`, (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          id: TASK_ID,
          title: "Deliveries on time",
          description: null,
          startDate: "2026-10-01",
          dueDate: "2026-12-31",
          cycleId: "c1",
          cycleName: "Q4 2026",
          weight: 0,
          status: "active",
          isRecurring: false,
          avatarUrl: null,
          employee: "Sani Yusuf",
          employeeId: OWNER_ID,
          departmentName: null,
          office: null,
          manager: null,
          progress: 40,
          kpi: null,
          team: null,
          updates: [],
          comments: [],
          attachments: [],
        },
      },
    }),
  );
  await page.route(`**/backend/api/feedback/task/${TASK_ID}`, (route) =>
    route.fulfill({
      json: {
        status: "success",
        data: {
          feedback: [
            {
              id: "f1",
              body: "Great week on the Lekki route.",
              kind: "praise",
              createdAt: "2026-11-20T10:00:00.000Z",
              senderName: "Chidi Nwosu",
              recipientName: "Sani Yusuf",
              mine: false,
            },
          ],
          requestsForMe: [],
          myRequests: [],
        },
      },
    }),
  );
  const sent = page.waitForRequest(
    (request) => request.method() === "POST" && request.url().endsWith("/api/feedback/quick"),
  );
  await page.route("**/backend/api/feedback/quick", (route) =>
    route.fulfill({ json: { status: "success", data: { id: "f2" } } }),
  );

  await page.goto(`/dashboard/performance/goals/${TASK_ID}`);
  await settle(page);
  await expect(page.getByText("Great week on the Lekki route.")).toBeVisible();

  await page.getByRole("button", { name: "Give feedback" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "To work on" }).click();
  await dialog.getByLabel("Your feedback").fill("Log fuel at each stop.");
  await dialog.getByRole("button", { name: "Send feedback" }).click();

  expect((await sent).postDataJSON()).toMatchObject({
    recipientId: OWNER_ID,
    goalId: TASK_ID,
    body: "Log fuel at each stop.",
    kind: "improve",
    shareScope: "person_managers",
  });
});
