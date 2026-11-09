import { payrollReportData } from "@/features/reports/config/report.data";
import { ReportsIndex } from "@/features/reports/ui/reports-index";
import { ClientGuard } from "@/lib/guard/ClientGuard";

export default function ReportsPage() {
  return (
    <ClientGuard need={["dashboard.login", "payroll.run.calculate"]} onMissing="/dashboard">
      <ReportsIndex
        description="Generate and view reports on payroll and employee pay."
        categories={payrollReportData}
      />
    </ClientGuard>
  );
}
