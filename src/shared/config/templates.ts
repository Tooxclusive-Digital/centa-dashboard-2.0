/**
 * Files people download: the example for each "Import" dialog, and the blank
 * tax filing schedules. They live on S3 (uploaded by the backend's
 * scripts/upload-templates.ts); the examples' sources are in the backend's
 * templates/import-examples, where a test imports each one.
 */
const TEMPLATES = "https://centa-hr.s3.amazonaws.com/templates";

export type ImportExample =
  | "employees"
  | "departments"
  | "job-roles"
  | "cost-centers"
  | "shifts"
  | "leave-types"
  | "leave-policies"
  | "holidays"
  | "reimbursements"
  | "assets";

export const importExampleUrl = (name: ImportExample) => `${TEMPLATES}/import-examples/${name}.csv`;

export const taxFilingTemplateUrl = (name: "paye" | "nhf" | "pension") =>
  `${TEMPLATES}/tax-filing/${name}-template.xlsx`;
