/** What someone's record can be missing, as the API names it, in the order shown. */
export type EmployeeGap =
  | "department"
  | "jobRole"
  | "salary"
  | "payGroup"
  | "bankAccount"
  | "tin"
  | "pensionPin"
  | "dateOfBirth"
  | "phone"
  | "emergencyContact";

const LABELS: Record<EmployeeGap, string> = {
  department: "Department",
  jobRole: "Job role",
  salary: "Salary",
  payGroup: "Pay group",
  bankAccount: "Bank account",
  tin: "TIN",
  pensionPin: "Pension PIN",
  dateOfBirth: "Date of birth",
  phone: "Phone",
  emergencyContact: "Emergency contact",
};

/** The page of the employee's record where each is filled in. */
const PAGES: { page: string; gaps: EmployeeGap[] }[] = [
  { page: "employment/edit", gaps: ["department", "jobRole", "payGroup"] },
  { page: "compensation/edit", gaps: ["salary"] },
  { page: "finance/edit", gaps: ["bankAccount", "tin", "pensionPin"] },
  { page: "personal/edit", gaps: ["dateOfBirth", "phone", "emergencyContact"] },
];

export type GapLink = { href: string; label: string };

/** What's missing, one link for each page it's fixed on: "Department, job role". */
export function gapLinks(employeeId: string, missing: readonly EmployeeGap[]): GapLink[] {
  return PAGES.flatMap(({ page, gaps }) => {
    const here = gaps.filter((gap) => missing.includes(gap));
    if (!here.length) return [];
    const names = here.map((gap, index) =>
      index === 0 || gap === "tin" ? LABELS[gap] : LABELS[gap].charAt(0).toLowerCase() + LABELS[gap].slice(1),
    );
    return [{ href: `/dashboard/employees/${employeeId}/${page}`, label: names.join(", ") }];
  });
}
