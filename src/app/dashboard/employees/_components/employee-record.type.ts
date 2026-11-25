import type React from "react";

import type { CompensationCard } from "./jobs/CompensationCard";
import type { EmploymentDetailsCard } from "./jobs/EmploymentDetailsCard";
import type { FinancialsCard } from "./jobs/FinancialsCard";
import type AttendanceComponent from "./Attendance";
import type LeaveBalanceAndRequest from "./LeaveBalanceAndRequest";
import type PayslipDetailsTable from "./PayslipDetails";
import type { CertificationsCard } from "./personal/CertificationsCard";
import type { FamilyCard } from "./personal/FamilyCard";
import type { HistoryCard } from "./personal/HistoryCard";
import type { ProfileCard } from "./personal/ProfileCard";

/**
 * One employee's record as the employee pages merge it: each tab's endpoint
 * adds its sections. Typed by the cards that show each section.
 */
export type EmployeeRecord = {
  avatarUrl?: string;
  core: React.ComponentProps<typeof ProfileCard>["core"] & React.ComponentProps<typeof EmploymentDetailsCard>["details"];
  profile: React.ComponentProps<typeof ProfileCard>["profile"];
  history: React.ComponentProps<typeof HistoryCard>["history"];
  dependents: React.ComponentProps<typeof FamilyCard>["family"];
  certifications: React.ComponentProps<typeof CertificationsCard>["certifications"];
  compensation: React.ComponentProps<typeof CompensationCard>["compensations"];
  finance: React.ComponentProps<typeof FinancialsCard>["financials"];
  payslipSummary: React.ComponentProps<typeof PayslipDetailsTable>["payslipSummary"];
  leaveBalance: React.ComponentProps<typeof LeaveBalanceAndRequest>["leaveBalance"];
  leaveRequests: React.ComponentProps<typeof LeaveBalanceAndRequest>["leaveRequests"];
  attendance: React.ComponentProps<typeof AttendanceComponent>["attendance"];
};
