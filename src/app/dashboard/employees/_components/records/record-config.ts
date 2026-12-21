import type { ZodTypeAny } from "zod";

import {
  bankFields,
  bankSchema,
  certificationFields,
  certificationSchema,
  compensationFields,
  compensationSchema,
  dependentFields,
  dependentSchema,
  historyFields,
  historySchema,
  profileByHrSchema,
  profileFields,
  profileSchema,
} from "../../schema/fields";
import type { FieldConfig } from "../personal/DynamicFormFields";

/**
 * The parts of an employee record edited on their own page. Lists (dependents,
 * history, certifications) have /new and /[recordId]/edit; the rest are one
 * record each and only have /edit.
 */
export type RecordKind =
  | "profile"
  | "dependent"
  | "history"
  | "certification"
  | "finance"
  | "compensation";

type RecordConfig = {
  /** Lower case, for "Add a …" / "Edit …". */
  noun: string;
  /** URL segment under the employee. */
  segment: string;
  /** Key in GET /api/employees/:id/full?sections=… */
  section: string;
  /** Which tab of the employee page it lives on. */
  tab: "personal" | "job";
  fields: FieldConfig[];
  schema: ZodTypeAny;
  /** Looser rules when HR fills it in for someone: nothing in it is required. */
  schemaForHr?: ZodTypeAny;
  create: (employeeId: string) => string;
  /** Lists only. Singletons are saved through `create`, which upserts. */
  update?: (recordId: string) => string;
};

export const RECORDS: Record<RecordKind, RecordConfig> = {
  profile: {
    noun: "personal information",
    segment: "personal",
    section: "profile",
    tab: "personal",
    fields: profileFields as FieldConfig[],
    schema: profileSchema,
    schemaForHr: profileByHrSchema,
    create: (id) => `/api/employee-profile/${id}`,
  },
  dependent: {
    noun: "dependent",
    segment: "dependents",
    section: "dependents",
    tab: "personal",
    fields: dependentFields as FieldConfig[],
    schema: dependentSchema,
    create: (id) => `/api/dependents/${id}`,
    update: (recordId) => `/api/dependents/${recordId}`,
  },
  history: {
    noun: "history",
    segment: "history",
    section: "history",
    tab: "personal",
    fields: historyFields as FieldConfig[],
    schema: historySchema,
    create: (id) => `/api/employee-history/${id}`,
    update: (recordId) => `/api/employee-history/${recordId}`,
  },
  certification: {
    noun: "certification",
    segment: "certifications",
    section: "certifications",
    tab: "personal",
    fields: certificationFields as FieldConfig[],
    schema: certificationSchema,
    create: (id) => `/api/employee-certifications/${id}`,
    update: (recordId) => `/api/employee-certifications/${recordId}`,
  },
  finance: {
    noun: "bank and tax details",
    segment: "finance",
    section: "finance",
    tab: "job",
    fields: bankFields as FieldConfig[],
    schema: bankSchema,
    create: (id) => `/api/employee-finance/${id}`,
  },
  compensation: {
    noun: "compensation",
    segment: "compensation",
    section: "compensation",
    tab: "job",
    fields: compensationFields as FieldConfig[],
    schema: compensationSchema,
    create: (id) => `/api/employee-compensation/${id}`,
  },
};

/** Where to add or edit a record. `base` is the employee page, e.g. /ess/profile. */
export function recordPath(
  base: string,
  kind: RecordKind,
  recordId?: string,
  query?: Record<string, string>,
) {
  const { segment, update } = RECORDS[kind];
  const path = !update
    ? `${base}/${segment}/edit`
    : recordId
      ? `${base}/${segment}/${recordId}/edit`
      : `${base}/${segment}/new`;
  return query ? `${path}?${new URLSearchParams(query)}` : path;
}

/** The default page for an employee in the dashboard. */
export const employeeBase = (employeeId: string) => `/dashboard/employees/${employeeId}`;
