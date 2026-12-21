/**
 * What a column of an uploaded staff list can be. The API reads the same
 * fields (its employee-import-fields.ts), so keep the two lists in step; the
 * names a header may go by are only used to guess a match here.
 */
export const UPLOAD_FIELDS = [
  { key: "firstName", label: "First name", names: ["first name", "firstname", "first", "given name", "forename"] },
  { key: "lastName", label: "Last name", names: ["last name", "lastname", "surname", "family name"] },
  { key: "fullName", label: "Full name", names: ["full name", "name", "employee name", "staff name"] },
  {
    key: "email",
    label: "Email",
    names: ["email", "e mail", "email address", "work email", "official email", "company email"],
  },
  {
    key: "startDate",
    label: "Start date",
    names: [
      "start date",
      "effective date",
      "employment start date",
      "date joined",
      "joining date",
      "date of joining",
      "employment date",
      "hire date",
      "date hired",
      "resumption date",
    ],
  },
  {
    key: "employeeNumber",
    label: "Employee ID",
    names: ["employee number", "employee no", "employee id", "staff id", "staff number", "staff no", "emp no", "emp id"],
  },
  { key: "department", label: "Department", names: ["department", "dept", "team", "unit"] },
  { key: "jobRole", label: "Job role", names: ["job role", "job title", "title", "position", "designation"] },
  { key: "location", label: "Location", names: ["location", "office", "branch", "store", "site", "work location"] },
  { key: "employmentStatus", label: "Employment status", names: ["employment status", "status", "employee status"] },
  {
    key: "grossSalary",
    label: "Gross salary (a year)",
    names: [
      "gross salary",
      "annual gross",
      "annual gross salary",
      "annual salary",
      "yearly salary",
      "yearly gross salary",
      "gross pay",
    ],
  },
  {
    key: "monthlySalary",
    label: "Gross salary (a month)",
    names: ["monthly salary", "monthly gross", "monthly gross salary", "gross monthly salary", "monthly pay"],
  },
  { key: "payGroup", label: "Pay group", names: ["pay group", "paygroup", "payroll group"] },
  {
    key: "managerEmail",
    label: "Manager’s email",
    names: ["manager email", "line manager email", "reports to email", "supervisor email"],
  },
  { key: "role", label: "Access in Centa", names: ["role", "access role", "user role", "centa role"] },
  // From our older example file. No longer asked for, still read.
  { key: "confirmed", label: "Confirmed", names: ["confirmed"] },
  {
    key: "isHeadOfDepartment",
    label: "Head of department",
    names: ["is head of department", "head of department", "hod"],
  },
] as const;

export type UploadField = (typeof UPLOAD_FIELDS)[number]["key"];
/** Each of the file's columns, and what it is; "" leaves it out. */
export type Matches = Record<string, UploadField | "">;
export type FileRow = Record<string, unknown>;
/** A person, by field, as they're checked, fixed and added. */
export type UploadRow = Partial<Record<Exclude<UploadField, "fullName" | "monthlySalary">, string>>;

export const fieldLabel = (key: UploadField) => UPLOAD_FIELDS.find((field) => field.key === key)!.label;

/** Case, spacing and punctuation ignored. */
const loose = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Our best guess at what each column is. A field goes to the first column that fits it. */
export function guessMatches(headers: readonly string[]): Matches {
  const taken = new Set<UploadField>();
  return Object.fromEntries(
    headers.map((header) => {
      const field = UPLOAD_FIELDS.find(({ names }) => (names as readonly string[]).includes(loose(header)));
      if (!field || taken.has(field.key)) return [header, ""];
      taken.add(field.key);
      return [header, field.key];
    }),
  );
}

/** One column given a field. No two columns can be the same thing, so another gives it up. */
export function rematch(matches: Matches, header: string, field: UploadField | ""): Matches {
  const next = Object.fromEntries(
    Object.entries(matches).map(([name, current]) => [name, field && current === field ? "" : current]),
  ) as Matches;
  return { ...next, [header]: field };
}

/** What still has no column, of the little that everyone needs. */
export function stillNeeded(matches: Matches): string[] {
  const has = new Set(Object.values(matches));
  const missing: string[] = [];
  if (!has.has("fullName") && !(has.has("firstName") && has.has("lastName"))) {
    missing.push(has.has("firstName") ? "last name" : has.has("lastName") ? "first name" : "name");
  }
  if (!has.has("email")) missing.push("email");
  if (!has.has("startDate")) missing.push("start date");
  return missing;
}

const asText = (value: unknown) => (value === null || value === undefined ? "" : String(value).trim());

/** Excel keeps a date as a day count (46037); shown and sent as 2026-01-15. */
export function asDate(value: unknown): string {
  const text = asText(value);
  if (!/^\d{5}(\.\d+)?$/.test(text)) return text;
  return new Date(Date.UTC(1899, 11, 30) + Math.floor(Number(text)) * 864e5).toISOString().slice(0, 10);
}

/** A month's pay as a year's, in kobo-free naira. Left as typed if it isn't a number, for the check to point out. */
function yearly(month: string) {
  const digits = month.replace(/[^0-9.-]/g, "");
  const amount = Number(digits);
  return digits && Number.isFinite(amount) ? String(Math.round(amount * 12)) : month;
}

/** The file's rows as people, by field. Rows with nothing in them are dropped. */
export function toUploadRows(rows: readonly FileRow[], matches: Matches): UploadRow[] {
  const columns = Object.entries(matches).filter((entry): entry is [string, UploadField] => entry[1] !== "");
  return rows.flatMap((raw) => {
    const row: UploadRow = {};
    let fullName = "";
    let month = "";
    for (const [header, field] of columns) {
      const text = field === "startDate" ? asDate(raw[header]) : asText(raw[header]);
      if (!text) continue;
      if (field === "fullName") fullName = text;
      else if (field === "monthlySalary") month = text;
      else row[field] = text;
    }
    if (month && !row.grossSalary) row.grossSalary = yearly(month);
    if (fullName) {
      const [first, ...rest] = fullName.split(/\s+/);
      row.firstName ??= first;
      if (!row.lastName && rest.length) row.lastName = rest.join(" ");
    }
    return Object.keys(row).length ? [row] : [];
  });
}
