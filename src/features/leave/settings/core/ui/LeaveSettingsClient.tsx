import PageHeader from "@/shared/ui/page-header";

import LeaveApprovalSettings from "./LeaveApprovalSettings";
import LeaveDaysAndEligibilitySettings from "./LeaveDaysAndEligibilitySettings";
import LeaveEntitlementSettings from "./LeaveEntitlementSettings";
import LeaveNotificationSettings from "./LeaveNotificationSettings";

export const LeaveSettingsClient = () => (
  <>
    <PageHeader title="Leave settings" />
    <LeaveApprovalSettings />
    <LeaveEntitlementSettings />
    <LeaveDaysAndEligibilitySettings />
    <LeaveNotificationSettings />
  </>
);
