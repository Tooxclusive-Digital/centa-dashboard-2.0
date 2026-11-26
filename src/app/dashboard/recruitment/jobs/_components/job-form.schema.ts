import { z } from "zod";
import { EmploymentType, JobType } from "@/types/enums";

/** The job create and edit forms. */
export const jobFormSchema = z.object({
  title: z.string().min(1),
  pipelineTemplateId: z.string().uuid().min(1, "Pipeline template is required"),
  country: z.string().min(1, "Country is required"),
  state: z.string().optional(),
  city: z.string().optional(),
  jobType: z.nativeEnum(JobType),
  employmentType: z.nativeEnum(EmploymentType),
  salaryRangeFrom: z.string().min(1, "Salary range from is required"),
  salaryRangeTo: z.string().min(1, "Salary range to is required"),
  currency: z.string().min(1, "Currency is required"),
  experienceLevel: z.string().optional(),
  yearsOfExperience: z.string().optional(),
  qualification: z.string().optional(),
  description: z.string().min(1, "Job description is required"),
  benefits: z.array(
    z.object({
      value: z.string().min(1, "Stage name is required"),
    }),
  ),
  responsibilities: z
    .array(
      z.object({
        value: z.string().min(1, "Stage name is required"),
      }),
    )
    .min(1, "At least one stage is required")
    .max(20, "Maximum 20 stages allowed"),
  requirements: z
    .array(
      z.object({
        value: z.string().min(1, "Stage name is required"),
      }),
    )
    .min(1, "At least one stage is required")
    .max(20, "Maximum 20 stages allowed"),
  deadlineDate: z.string(),
  externalJobId: z.string().optional(),
});

export type JobFormValues = z.infer<typeof jobFormSchema>;
