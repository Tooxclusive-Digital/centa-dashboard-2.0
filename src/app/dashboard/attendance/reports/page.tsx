import { timeOffReportData } from "@/features/reports/config/report.data";
import { ReportsIndex } from "@/features/reports/ui/reports-index";

export default function ReportsPage() {
  return (
    <ReportsIndex
      description="Generate and view reports on attendance and time off."
      categories={timeOffReportData}
    />
  );
}
