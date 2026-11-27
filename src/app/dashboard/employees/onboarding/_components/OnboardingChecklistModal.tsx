import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Badge } from "@/shared/ui/badge";
import { Progress } from "@/shared/ui/progress";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { CheckCircle, Clock } from "lucide-react";
import { useUpdateMutation } from "@/shared/hooks/useUpdateMutation";

type ChecklistItem = {
  id: string;
  title: string;
  order: number;
  dueDaysAfterStart: number;
  status?: "completed" | "pending"; // Optional now
};

type Props = {
  checklist: ChecklistItem[];
  employeeName: string;
  employeeId: string;
};

export default function OnboardingChecklistModal({
  checklist,
  employeeName,
  employeeId,
}: Props) {
  const total = checklist.length;
  const completed = checklist.filter((c) => c.status === "completed").length;
  const percent = total ? Math.round((completed / total) * 100) : 0;

  const updateChecklistStatus = useUpdateMutation({
    endpoint: `/api/onboarding/employee-checklist/${employeeId}`,
    successMessage: "Checklist updated successfully",
    refetchKey: "onboarding-employees",
  });

  const handleChecklistUpdate = async (checklistId: string) => {
    await updateChecklistStatus({
      checklistId: checklistId,
      status: "completed",
    });
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {/* Clicking the row opens the checklist; clicks on the bar itself
            open it directly, so the row ignores them. */}
        <div className="cursor-pointer w-32" data-row-primary data-row-click-ignore>
          <Progress value={percent} className="h-1.5" />
          {/* Compact form: the sentence wrapped onto three lines in a table
              column and made every row tall. */}
          <div className="text-xs text-muted-foreground mt-1.5 tabular-nums whitespace-nowrap">
            {completed}/{total} · {percent}%
          </div>
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-xl min-h-[500px]">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">
            {employeeName}&apos;s Onboarding Checklist
          </DialogTitle>
        </DialogHeader>

        <div className="mb-4">
          <Progress value={percent} />
          <div className="text-sm text-muted-foreground mt-1">
            {completed} of {total} tasks completed ({percent}%)
          </div>
        </div>

        <ScrollArea className="pr-2">
          <ul className="space-y-4">
            {checklist.map((item) => {
              const isComplete = item.status === "completed";
              const lowerTitle = item.title.toLowerCase();
              const shouldDisable =
                lowerTitle.includes("basic") ||
                lowerTitle.includes("bank") ||
                lowerTitle.includes("tax") ||
                lowerTitle.includes("upload");

              return (
                <li key={item.id} className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <span className="text-xs text-muted-foreground">
                      Due Day {item.dueDaysAfterStart}
                    </span>
                  </div>

                  {isComplete ? (
                    <Badge variant="approved">
                      <CheckCircle className="w-4 h-4 mr-1" /> Completed
                    </Badge>
                  ) : (
                    <button
                      className="focus:outline-hidden"
                      onClick={() => handleChecklistUpdate(item.id)}
                      disabled={shouldDisable}
                    >
                      <Badge
                        variant="pending"
                        role="button"
                        className={
                          shouldDisable ? "opacity-50 cursor-not-allowed" : ""
                        }
                      >
                        <Clock className="w-4 h-4 mr-1" /> Mark complete
                      </Badge>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
