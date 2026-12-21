import { z } from "zod";
import { CalendarIcon } from "lucide-react";
export type AllowedCols = 1 | 2 | 3 | 4 | 6 | 12;

export type FieldConfig = {
  name: string;
  label: string;
  required?: boolean;
  type: "text" | "date" | "boolean" | "textarea" | "enum";
  controlType?: "popoverCalendar" | "checkbox";
  icon?: React.ElementType;
  cols?: AllowedCols | undefined;
};

// each entry drives one form row
export const profileFields: FieldConfig[] = [
  {
    name: "dateOfBirth",
    label: "Date of birth",
    required: true,
    type: "date",
    controlType: "popoverCalendar",
    icon: CalendarIcon,
    cols: 6 as AllowedCols,
  },
  {
    name: "gender",
    label: "Gender",
    required: true,
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "maritalStatus",
    label: "Marital status",
    type: "text",
    cols: 6 as AllowedCols,
  },
  { name: "address", label: "Address", type: "text", cols: 6 as AllowedCols },
  { name: "state", label: "State", type: "text", cols: 6 as AllowedCols },
  { name: "country", label: "Country", type: "text", cols: 6 as AllowedCols },
  {
    name: "phone",
    label: "Phone",
    required: true,
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "emergencyName",
    label: "Emergency contact name",
    required: true,
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "emergencyPhone",
    label: "Emergency contact phone",
    required: true,
    type: "text",
    cols: 6 as AllowedCols,
  },
];

// src/schema/dependentFields.ts
export const dependentFields = [
  {
    name: "name",
    label: "Name",
    required: true,
    type: "text",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "relationship",
    label: "Relationship",
    required: true,
    type: "text",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "dateOfBirth",
    label: "Date of birth",
    required: true,
    type: "date",
    controlType: "popoverCalendar",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "isBeneficiary",
    label: "Beneficiary",
    required: false,
    type: "boolean",
    controlType: "checkbox",
    cols: 6 as AllowedCols, // half width
  },
];

// src/schema/historyFields.ts
export const historyFields = [
  {
    name: "type",
    label: "Type",
    required: true,
    type: "enum",
    options: ["employment", "education"],
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "title",
    label: "Title",
    required: true,
    type: "text",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "institution",
    label: "Institution or company",
    type: "text",
    cols: 12 as AllowedCols, // full width
  },
  {
    name: "startDate",
    label: "Start date",
    type: "date",
    controlType: "popoverCalendar",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "endDate",
    label: "End date",
    type: "date",
    controlType: "popoverCalendar",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "description",
    label: "Description",
    type: "textarea",
    cols: 12 as AllowedCols, // full width
  },
];

// src/schema/certificationFields.ts
export const certificationFields = [
  {
    name: "name",
    label: "Certification name",
    required: true,
    type: "text",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "authority",
    label: "Issuing authority",
    type: "text",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "licenseNumber",
    label: "Licence number",
    type: "text",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "issueDate",
    label: "Issue date",
    type: "date",
    controlType: "popoverCalendar",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "expiryDate",
    label: "Expiry date",
    type: "date",
    required: false,
    controlType: "popoverCalendar",
    cols: 6 as AllowedCols, // half width
  },
  {
    name: "documentUrl",
    label: "Document link",
    type: "text",
    cols: 12 as AllowedCols, // full width
  },
];

// Financial: Bank Information Fields
export const bankFields: FieldConfig[] = [
  {
    name: "bankName",
    label: "Bank name",
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "bankBranch",
    label: "Bank branch",
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "bankAccountNumber",
    label: "Account number",
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "bankAccountName",
    label: "Account name",
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "tin",
    label: "Tax ID (TIN)",
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "pensionPin",
    label: "Pension PIN",
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "nhfNumber",
    label: "NHF number",
    type: "text",
    cols: 6 as AllowedCols,
  },
];

// Financial: Compensation Information Fields
export const compensationFields: FieldConfig[] = [
  {
    name: "startDate",
    label: "Effective date",
    required: true,
    type: "date",
    controlType: "popoverCalendar",
    icon: CalendarIcon,
    cols: 6 as AllowedCols,
  },
  {
    name: "grossSalary",
    label: "Gross salary",
    required: true,
    type: "text",
    cols: 6 as AllowedCols,
  },
  {
    name: "annualRent",
    label: "Annual rent (for rent relief)",
    type: "text",
    cols: 6 as AllowedCols,
  },
];

export const profileSchema = z.object({
  dateOfBirth: z
    .string()
    .nonempty("Date of Birth is required")
    .refine((s) => !isNaN(Date.parse(s)), { message: "Invalid date" }),
  gender: z.string().nonempty("Gender is required"),
  maritalStatus: z.string().optional(),
  address: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  phone: z.string().nonempty("Phone is required"),
  emergencyName: z.string().nonempty("Emergency Contact Name is required"),
  emergencyPhone: z.string().nonempty("Emergency contact phone is required"),
});

export type ProfileForm = z.infer<typeof profileSchema>;

/** The same details when HR fills them in for someone: whatever they have so far. */
export const profileByHrSchema = z.object({
  dateOfBirth: z
    .string()
    .optional()
    .refine((s) => !s || !isNaN(Date.parse(s)), { message: "Invalid date" }),
  gender: z.string().optional(),
  maritalStatus: z.string().optional(),
  address: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  phone: z.string().optional(),
  emergencyName: z.string().optional(),
  emergencyPhone: z.string().optional(),
});

export const dependentSchema = z.object({
  name: z.string().min(1, "Name is required"),
  relationship: z.string().min(1, "Relationship is required"),
  dateOfBirth: z
    .string()
    .refine((s) => !isNaN(Date.parse(s)), { message: "Invalid date" }),
  isBeneficiary: z.boolean().optional().default(false),
});

export type DependentForm = z.infer<typeof dependentSchema>;

export const historySchema = z.object({
  type: z.enum([
    "employment",
    "education",
    "certification",
    "promotion",
    "transfer",
    "termination",
  ]),
  title: z.string().min(1, "Title is required"),
  institution: z.string().optional(),
  startDate: z
    .string()
    .refine((s) => !s || !isNaN(Date.parse(s)), { message: "Invalid date" }),
  endDate: z
    .string()
    .refine((s) => !s || !isNaN(Date.parse(s)), { message: "Invalid date" }),
  description: z.string().optional(),
});

export type HistoryForm = z.infer<typeof historySchema>;

export const certificationSchema = z.object({
  name: z.string().min(1, "Certification name is required"),
  authority: z.string().optional(),
  licenseNumber: z.string().optional(),
  issueDate: z
    .string()
    .refine((s) => !s || !isNaN(Date.parse(s)), { message: "Invalid date" }),
  expiryDate: z
    .string()
    .refine((s) => !s || !isNaN(Date.parse(s)), { message: "Invalid date" })
    .optional(),
  documentUrl: z.union([z.literal(""), z.string().url("Enter a full link, starting https://")]).optional(),
});

export type CertificationForm = z.infer<typeof certificationSchema>;

/** Saved as the details come in: nobody has all of these to hand on day one. */
export const bankSchema = z
  .object({
    bankName: z.string().optional(),
    bankBranch: z.string().optional(),
    bankAccountNumber: z.string().optional(),
    bankAccountName: z.string().optional(),
    tin: z.string().optional(),
    pensionPin: z.string().optional(),
    nhfNumber: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    // An account can't be paid into without all three.
    const account = [
      ["bankName", "Add the bank’s name"],
      ["bankAccountNumber", "Add the account number"],
      ["bankAccountName", "Add the name on the account"],
    ] as const;
    if (!account.some(([key]) => values[key]?.trim())) return;
    for (const [key, message] of account) {
      if (!values[key]?.trim()) ctx.addIssue({ code: "custom", path: [key], message });
    }
  });

export type BankForm = z.infer<typeof bankSchema>;

export const compensationSchema = z.object({
  startDate: z
    .string()
    .nonempty("Compensation Effective date is required")
    .refine((s) => !isNaN(Date.parse(s)), { message: "Invalid date" }),
  grossSalary: z
    .string()
    .min(1, "Gross salary is required")
    .refine((v) => Number.isFinite(Number(v.replace(/,/g, ""))), { message: "Enter a number" }),
  annualRent: z
    .string()
    .optional()
    .refine((v) => !v || (Number.isFinite(Number(v.replace(/,/g, ""))) && Number(v.replace(/,/g, "")) >= 0), {
      message: "Enter the rent as a number, or leave it blank",
    }),
});

export type CompensationForm = z.infer<typeof compensationSchema>;
