import { DashboardCard, EmptyNote } from "@/shared/ui/dashboard-card";
import { DataTable } from "@/shared/ui/data-table";

import { StageHistoryItem, stageHistoryColumns } from "./StageHistoryColumns";

export default function StageHistorySection({
  stageHistory,
}: {
  stageHistory: StageHistoryItem[] | undefined;
}) {
  if (!stageHistory?.length) {
    return (
      <DashboardCard title="Stage history">
        <EmptyNote>No stage changes yet.</EmptyNote>
      </DashboardCard>
    );
  }
  return <DataTable columns={stageHistoryColumns} data={stageHistory} />;
}
