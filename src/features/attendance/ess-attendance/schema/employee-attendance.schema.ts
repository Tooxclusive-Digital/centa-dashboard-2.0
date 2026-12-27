import { z } from "zod";

export const attendanceRecordSchema = z.object({
  date: z.string(),
  checkInTime: z.string().nullable(),
  checkOutTime: z.string().nullable(),
  workedMinutes: z.number().nullish(),
  // Every status the API sends. A missing one made the whole month fail to load.
  status: z.enum(["present", "late", "absent", "weekend", "holiday", "on_leave", "day_off"]),
});

export const attendanceMonthResponseSchema = z.object({
  data: z.object({
    data: z.object({
      summaryList: z.array(attendanceRecordSchema),
    }),
  }),
});

export type AttendanceRecordSchema = z.infer<typeof attendanceRecordSchema>;
