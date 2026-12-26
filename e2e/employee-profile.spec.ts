import { expect, test } from "./support/app";

/** Someone added with a name, email and start date only: the API sends null for their pay. */
const NEW_STARTER = {
  core: {
    id: "e-ada",
    firstName: "Ada",
    lastName: "Obi",
    employeeNumber: "E-001",
    employmentStatus: "probation",
    effectiveDate: "2026-12-01",
    probationEndDate: null,
    employeeManager: { id: "", firstName: "", lastName: "", email: "" },
    confirmed: false,
  },
  profile: {},
  history: [],
  dependents: [],
  certifications: [],
  compensation: null,
  finance: {},
};

test("the Employment tab opens for someone with no pay recorded", async ({ page }) => {
  await page.route("**/backend/api/employees/e-ada/full**", (route) =>
    route.fulfill({ json: { status: "success", data: { data: NEW_STARTER } } }),
  );

  await page.goto("/dashboard/employees/e-ada?tab=job");
  await expect(page.getByRole("heading", { name: "Employment Details" })).toBeVisible();
  await expect(page.getByText("No pay recorded yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit compensation" })).toHaveAttribute(
    "href",
    "/dashboard/employees/e-ada/compensation/edit",
  );
});
