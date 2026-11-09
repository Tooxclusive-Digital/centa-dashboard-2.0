import { DashboardCard, EmptyNote, Figure } from "@/shared/ui/dashboard-card";

import {
  SegmentLegend,
  SegmentedBar,
  type Segment,
} from "@/shared/ui/segmented-bar";
import CommentForm from "./CommentForm";
import type { ReviewAttendance } from "./detail/types";

export default function AttendanceSection({
  attendance,
  assessmentId,
  comment,
  readOnly = false,
}: {
  attendance: ReviewAttendance;
  assessmentId: string;
  comment: string;
  readOnly?: boolean;
}) {
  const { totalDays, present, absent, late } = attendance;
  const other = Math.max(totalDays - present - absent - late, 0);
  const rate = totalDays ? Math.round(((present + late) / totalDays) * 100) : 0;

  const segments: Segment[] = [
    { label: "Present", value: present, color: "#00809A" },
    { label: "Absent", value: absent, color: "#F2546B" },
    { label: "Late", value: late, color: "#B8790A" },
    ...(other > 0 ? [{ label: "Other", value: other, color: "#AEB7C0" }] : []),
  ];

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <DashboardCard title="Attendance" description="Recorded during this cycle">
        {totalDays === 0 ? (
          <EmptyNote>No attendance recorded during this cycle.</EmptyNote>
        ) : (
          <>
            <Figure
              value={`${rate}%`}
              label={`Present or late, out of ${totalDays} recorded ${totalDays === 1 ? "day" : "days"}`}
            />
            <SegmentedBar label="Attendance" segments={segments} />
            <SegmentLegend segments={segments} />
          </>
        )}
      </DashboardCard>

      <CommentForm
        name="attendanceComment"
        assessmentId={assessmentId}
        comment={comment}
        readOnly={readOnly}
      />
    </div>
  );
}
