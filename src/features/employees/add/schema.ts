import { z } from "zod";

const optional = z.string().optional();

/** Adding someone: their name, email and start date. Everything else can wait. */
export const addEmployeeSchema = z
  .object({
    firstName: z.string().trim().min(1, "Add their first name"),
    lastName: z.string().trim().min(1, "Add their last name"),
    email: z.string().trim().email("Add their work email address"),
    employmentStartDate: z.string().min(1, "Add the date they start"),

    sendTasks: z.boolean(),
    onboardingTemplateId: optional,

    departmentId: optional,
    jobRoleId: optional,
    locationId: optional,
    employmentStatus: z.enum(["active", "probation", "on_leave"]),
    probationEndDate: optional,
    companyRoleId: optional,
    employeeNumber: optional,

    grossSalary: optional.refine((value) => !value || amount(value) !== null, "Enter the salary as a number"),
    payGroupId: optional,
    costCenterId: optional,

    dateOfBirth: optional,
    phone: optional,
    gender: optional,
    maritalStatus: optional,
    address: optional,
    state: optional,
    country: optional,
    emergencyName: optional,
    emergencyPhone: optional,

    bankName: optional,
    bankAccountNumber: optional,
    bankAccountName: optional,
    tin: optional,
    pensionPin: optional,
    nhfNumber: optional,
  })
  .superRefine((values, ctx) => {
    if (values.sendTasks && !values.onboardingTemplateId) {
      ctx.addIssue({ code: "custom", path: ["onboardingTemplateId"], message: "Choose the tasks to send" });
    }
    if (Boolean(values.bankName) !== Boolean(values.bankAccountNumber?.trim())) {
      ctx.addIssue(
        values.bankName
          ? { code: "custom", path: ["bankAccountNumber"], message: "Add the account number" }
          : { code: "custom", path: ["bankName"], message: "Choose the bank" },
      );
    }
  });

export type AddEmployeeValues = z.infer<typeof addEmployeeSchema>;

/** "₦2,400,000" as a number; null when it isn't one. */
function amount(value: string) {
  const text = value.replace(/[₦,\s]/g, "");
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

/**
 * What's sent: only what was filled in. With onboarding tasks, the API marks
 * them Onboarding until theirs are done, so no status is sent.
 */
export function toRequest({ sendTasks, onboardingTemplateId, employmentStatus, probationEndDate, grossSalary, ...rest }: AddEmployeeValues) {
  const body: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(rest)) {
    const text = value?.trim();
    if (text) body[key] = text;
  }
  if (sendTasks) body.onboardingTemplateId = onboardingTemplateId;
  else body.employmentStatus = employmentStatus;
  if (probationEndDate && (sendTasks || employmentStatus === "probation")) body.probationEndDate = probationEndDate;
  const salary = grossSalary ? amount(grossSalary) : null;
  if (salary) body.grossSalary = salary;
  return body;
}
