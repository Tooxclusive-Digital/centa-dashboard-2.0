import { z } from "zod";

export const announcementSchema = z.object({
  title: z.string().min(1, "Title is required"),
  body: z.string().min(1, "Body is required"),
  categoryId: z.string().uuid().nullable().optional(),
  departmentId: z.string().uuid().nullable().optional(),
  locationId: z.string().uuid().nullable().optional(),
  publishedAt: z.string().nullable().optional(),
  isPublished: z.boolean().optional(),
});

export type AnnouncementFormValues = z.infer<typeof announcementSchema>;
